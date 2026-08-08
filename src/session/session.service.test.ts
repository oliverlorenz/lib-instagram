import type { Page } from 'playwright';
import { mockBrowserService } from '../browser/browser.mocks';
import { SessionService } from './session.service';
import { LoginTimeoutError, SessionNotAuthenticatedError } from './session.errors';

function timeoutError(): Error {
  const error = new Error('Timeout 30000ms exceeded');
  error.name = 'TimeoutError';
  return error;
}

function fakePage(url: string): { page: Page; close: jest.Mock; waitForURL: jest.Mock } {
  const close = jest.fn().mockResolvedValue(undefined);
  const waitForURL = jest.fn().mockResolvedValue(undefined);
  const page = {
    url: jest.fn().mockReturnValue(url),
    close,
    waitForURL,
  } as unknown as Page;
  return { page, close, waitForURL };
}

describe('SessionService', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  describe('isLoggedIn', () => {
    test('returns true and closes the page when navigation leaves the login URL', async () => {
      const { page, close } = fakePage('https://www.instagram.com/');
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      mockBrowserService.navigateOrFail.mockResolvedValue({} as never);
      const service = SessionService.createInstance(mockBrowserService);

      await expect(service.isLoggedIn()).resolves.toBe(true);
      expect(close).toHaveBeenCalled();
    });

    test('returns false when still on the login URL', async () => {
      const { page } = fakePage('https://www.instagram.com/accounts/login/');
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      mockBrowserService.navigateOrFail.mockResolvedValue({} as never);
      const service = SessionService.createInstance(mockBrowserService);

      await expect(service.isLoggedIn()).resolves.toBe(false);
    });
  });

  describe('isLoggedInOrFail', () => {
    test('resolves when logged in', async () => {
      const { page } = fakePage('https://www.instagram.com/');
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      mockBrowserService.navigateOrFail.mockResolvedValue({} as never);
      const service = SessionService.createInstance(mockBrowserService);

      await expect(service.isLoggedInOrFail()).resolves.toBeUndefined();
    });

    test('throws SessionNotAuthenticatedError when not logged in', async () => {
      const { page } = fakePage('https://www.instagram.com/accounts/login/');
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      mockBrowserService.navigateOrFail.mockResolvedValue({} as never);
      const service = SessionService.createInstance(mockBrowserService);

      await expect(service.isLoggedInOrFail()).rejects.toThrow(SessionNotAuthenticatedError);
    });
  });

  describe('login', () => {
    test('returns true immediately when already logged in after navigating', async () => {
      const { page, waitForURL, close } = fakePage('https://www.instagram.com/');
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      mockBrowserService.navigateOrFail.mockResolvedValue({} as never);
      const service = SessionService.createInstance(mockBrowserService);

      await expect(service.login()).resolves.toBe(true);
      expect(waitForURL).not.toHaveBeenCalled();
      expect(close).toHaveBeenCalled();
    });

    test('waits for manual login and returns true once the URL leaves the login page', async () => {
      const { page, waitForURL } = fakePage('https://www.instagram.com/accounts/login/');
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      mockBrowserService.navigateOrFail.mockResolvedValue({} as never);
      const service = SessionService.createInstance(mockBrowserService);

      await expect(service.login()).resolves.toBe(true);
      expect(waitForURL).toHaveBeenCalled();
    });

    test('returns false when manual login times out', async () => {
      const { page, waitForURL } = fakePage('https://www.instagram.com/accounts/login/');
      waitForURL.mockRejectedValue(timeoutError());
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      mockBrowserService.navigateOrFail.mockResolvedValue({} as never);
      const service = SessionService.createInstance(mockBrowserService);

      await expect(service.login()).resolves.toBe(false);
    });

    test('propagates non-timeout errors', async () => {
      const { page, waitForURL, close } = fakePage('https://www.instagram.com/accounts/login/');
      waitForURL.mockRejectedValue(new Error('page closed'));
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      mockBrowserService.navigateOrFail.mockResolvedValue({} as never);
      const service = SessionService.createInstance(mockBrowserService);

      await expect(service.login()).rejects.toThrow('page closed');
      expect(close).toHaveBeenCalled();
    });
  });

  describe('loginOrFail', () => {
    test('resolves when login succeeds', async () => {
      const { page } = fakePage('https://www.instagram.com/');
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      mockBrowserService.navigateOrFail.mockResolvedValue({} as never);
      const service = SessionService.createInstance(mockBrowserService);

      await expect(service.loginOrFail()).resolves.toBeUndefined();
    });

    test('throws LoginTimeoutError when login times out', async () => {
      const { page, waitForURL } = fakePage('https://www.instagram.com/accounts/login/');
      waitForURL.mockRejectedValue(timeoutError());
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      mockBrowserService.navigateOrFail.mockResolvedValue({} as never);
      const service = SessionService.createInstance(mockBrowserService);

      await expect(service.loginOrFail()).rejects.toThrow(LoginTimeoutError);
    });
  });
});
