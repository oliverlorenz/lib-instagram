import * as os from 'node:os';
import * as path from 'node:path';
import { chromium } from 'playwright';
import type { BrowserContext, Page, Response } from 'playwright';
import type { BrowserConfig, BrowserConfigOptions } from './browser.types';
import {
  BrowserLaunchError,
  BrowserNavigationError,
  BrowserNavigationTimeoutError,
  BrowserNotLaunchedError,
} from './browser.errors';

const DEFAULT_USER_DATA_DIR = path.join(os.homedir(), '.lib-instagram', 'browser-profile');
const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const DEFAULT_VIEWPORT = { width: 1280, height: 900 };

export class BrowserService {
  public static createInstance(options: BrowserConfigOptions = {}): BrowserService {
    return new BrowserService({
      headless: options.headless ?? true,
      userDataDir: options.userDataDir ?? DEFAULT_USER_DATA_DIR,
      timeoutMs: options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      userAgent: options.userAgent ?? DEFAULT_USER_AGENT,
    });
  }

  constructor(private readonly config: BrowserConfig) {}

  private context: BrowserContext | undefined;

  public async launch(): Promise<void> {
    try {
      this.context = await chromium.launchPersistentContext(this.config.userDataDir, {
        headless: this.config.headless,
        userAgent: this.config.userAgent,
        viewport: DEFAULT_VIEWPORT,
      });
    } catch (error) {
      throw new BrowserLaunchError(`Failed to launch browser: ${this.messageOf(error)}`);
    }
  }

  public async close(): Promise<void> {
    if (this.context === undefined) {
      return;
    }
    await this.context.close();
    this.context = undefined;
  }

  public async openPage(): Promise<Page | undefined> {
    if (this.context === undefined) {
      return undefined;
    }
    return this.context.newPage();
  }

  public async openPageOrFail(): Promise<Page> {
    const page = await this.openPage();
    if (page === undefined) {
      throw new BrowserNotLaunchedError('Browser context is not launched. Call launch() first.');
    }
    return page;
  }

  public async navigate(page: Page, url: string): Promise<Response | undefined> {
    try {
      const response = await page.goto(url, {
        waitUntil: 'networkidle',
        timeout: this.config.timeoutMs,
      });
      return response ?? undefined;
    } catch (error) {
      if (this.isTimeoutError(error)) {
        throw new BrowserNavigationTimeoutError(
          `Navigation to ${url} timed out after ${this.config.timeoutMs}ms`,
        );
      }
      throw new BrowserNavigationError(`Failed to navigate to ${url}: ${this.messageOf(error)}`);
    }
  }

  public async navigateOrFail(page: Page, url: string): Promise<Response> {
    const response = await this.navigate(page, url);
    if (response === undefined) {
      throw new BrowserNavigationError(`Navigation to ${url} returned no response`);
    }
    return response;
  }

  public async captureResponse(
    page: Page,
    urlMatcher: string | RegExp | ((response: Response) => boolean | Promise<boolean>),
    action: () => Promise<void>,
  ): Promise<Response> {
    try {
      const [response] = await Promise.all([
        page.waitForResponse(urlMatcher, { timeout: this.config.timeoutMs }),
        action(),
      ]);
      return response;
    } catch (error) {
      if (this.isTimeoutError(error)) {
        throw new BrowserNavigationTimeoutError(
          `Waiting for a matching response timed out after ${this.config.timeoutMs}ms`,
        );
      }
      throw new BrowserNavigationError(
        `Failed to capture a matching response: ${this.messageOf(error)}`,
      );
    }
  }

  private isTimeoutError(error: unknown): boolean {
    return error instanceof Error && error.name === 'TimeoutError';
  }

  private messageOf(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
