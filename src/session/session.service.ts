import type { BrowserService } from '../browser';
import { LoginTimeoutError, SessionNotAuthenticatedError } from './session.errors';
import type { SessionConfig, SessionConfigOptions } from './session.types';

const DEFAULT_LOGIN_URL = 'https://www.instagram.com/accounts/login/';
const DEFAULT_LOGIN_TIMEOUT_MS = 5 * 60_000;

export class SessionService {
  public static createInstance(
    browserService: BrowserService,
    options: SessionConfigOptions = {},
  ): SessionService {
    return new SessionService(browserService, {
      loginUrl: options.loginUrl ?? DEFAULT_LOGIN_URL,
      loginTimeoutMs: options.loginTimeoutMs ?? DEFAULT_LOGIN_TIMEOUT_MS,
    });
  }

  constructor(
    private readonly browserService: BrowserService,
    private readonly config: SessionConfig,
  ) {}

  public async isLoggedIn(): Promise<boolean> {
    const page = await this.browserService.openPageOrFail();
    try {
      await this.browserService.navigateOrFail(page, this.config.loginUrl);
      return !this.isLoginUrl(page.url());
    } finally {
      await page.close();
    }
  }

  public async isLoggedInOrFail(): Promise<void> {
    const loggedIn = await this.isLoggedIn();
    if (!loggedIn) {
      throw new SessionNotAuthenticatedError(
        'Not logged in to Instagram. Call SessionService.login() first.',
      );
    }
  }

  public async login(): Promise<boolean> {
    const page = await this.browserService.openPageOrFail();
    try {
      await this.browserService.navigateOrFail(page, this.config.loginUrl);
      if (!this.isLoginUrl(page.url())) {
        return true;
      }
      await page.waitForURL((url) => !this.isLoginUrl(url.toString()), {
        timeout: this.config.loginTimeoutMs,
      });
      return true;
    } catch (error) {
      if (this.isTimeoutError(error)) {
        return false;
      }
      throw error;
    } finally {
      await page.close();
    }
  }

  public async loginOrFail(): Promise<void> {
    const success = await this.login();
    if (!success) {
      throw new LoginTimeoutError(
        `Login was not completed within ${this.config.loginTimeoutMs}ms. Log in manually in the browser window that was opened.`,
      );
    }
  }

  private isLoginUrl(url: string): boolean {
    return url.includes('/accounts/login');
  }

  private isTimeoutError(error: unknown): boolean {
    return error instanceof Error && error.name === 'TimeoutError';
  }
}
