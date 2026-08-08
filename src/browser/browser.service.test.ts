import { chromium } from 'playwright';
import type { BrowserContext, Page, Response } from 'playwright';
import { BrowserService } from './browser.service';
import {
  BrowserLaunchError,
  BrowserNavigationError,
  BrowserNavigationTimeoutError,
  BrowserNotLaunchedError,
} from './browser.errors';

jest.mock('playwright', () => ({
  chromium: {
    launchPersistentContext: jest.fn(),
  },
}));

const launchPersistentContextMock = chromium.launchPersistentContext as jest.MockedFunction<
  typeof chromium.launchPersistentContext
>;

function timeoutError(): Error {
  const error = new Error('Timeout 30000ms exceeded');
  error.name = 'TimeoutError';
  return error;
}

describe('BrowserService', () => {
  beforeEach(() => {
    launchPersistentContextMock.mockReset();
  });

  describe('launch', () => {
    test('launches a persistent context with the configured options', async () => {
      const context = {} as BrowserContext;
      launchPersistentContextMock.mockResolvedValue(context);
      const service = BrowserService.createInstance({
        userDataDir: '/tmp/profile',
        headless: false,
      });

      await service.launch();

      expect(launchPersistentContextMock).toHaveBeenCalledWith(
        '/tmp/profile',
        expect.objectContaining({ headless: false }),
      );
    });

    test('throws BrowserLaunchError when Chromium fails to launch', async () => {
      launchPersistentContextMock.mockRejectedValue(new Error('boom'));
      const service = BrowserService.createInstance();

      await expect(service.launch()).rejects.toThrow(BrowserLaunchError);
    });
  });

  describe('close', () => {
    test('closes the launched context', async () => {
      const close = jest.fn().mockResolvedValue(undefined);
      const context = { close } as unknown as BrowserContext;
      launchPersistentContextMock.mockResolvedValue(context);
      const service = BrowserService.createInstance();
      await service.launch();

      await service.close();

      expect(close).toHaveBeenCalled();
    });

    test('does nothing when the browser was never launched', async () => {
      const service = BrowserService.createInstance();

      await expect(service.close()).resolves.toBeUndefined();
    });
  });

  describe('openPage', () => {
    test('returns undefined when the browser has not been launched', async () => {
      const service = BrowserService.createInstance();

      await expect(service.openPage()).resolves.toBeUndefined();
    });

    test('opens a new page in the launched context', async () => {
      const page = {} as Page;
      const newPage = jest.fn().mockResolvedValue(page);
      const context = { newPage } as unknown as BrowserContext;
      launchPersistentContextMock.mockResolvedValue(context);
      const service = BrowserService.createInstance();
      await service.launch();

      await expect(service.openPage()).resolves.toBe(page);
    });
  });

  describe('openPageOrFail', () => {
    test('throws BrowserNotLaunchedError when the browser has not been launched', async () => {
      const service = BrowserService.createInstance();

      await expect(service.openPageOrFail()).rejects.toThrow(BrowserNotLaunchedError);
    });

    test('returns the page when the browser has been launched', async () => {
      const page = {} as Page;
      const newPage = jest.fn().mockResolvedValue(page);
      const context = { newPage } as unknown as BrowserContext;
      launchPersistentContextMock.mockResolvedValue(context);
      const service = BrowserService.createInstance();
      await service.launch();

      await expect(service.openPageOrFail()).resolves.toBe(page);
    });
  });

  describe('navigate', () => {
    test('navigates to the given URL and returns the response', async () => {
      const response = {} as Response;
      const goto = jest.fn().mockResolvedValue(response);
      const page = { goto } as unknown as Page;
      const service = BrowserService.createInstance();

      await expect(service.navigate(page, 'https://example.com')).resolves.toBe(response);
      expect(goto).toHaveBeenCalledWith(
        'https://example.com',
        expect.objectContaining({ waitUntil: 'networkidle' }),
      );
    });

    test('returns undefined when navigation produces no response', async () => {
      const goto = jest.fn().mockResolvedValue(null);
      const page = { goto } as unknown as Page;
      const service = BrowserService.createInstance();

      await expect(service.navigate(page, 'https://example.com')).resolves.toBeUndefined();
    });

    test('throws BrowserNavigationTimeoutError when navigation times out', async () => {
      const goto = jest.fn().mockRejectedValue(timeoutError());
      const page = { goto } as unknown as Page;
      const service = BrowserService.createInstance();

      await expect(service.navigate(page, 'https://example.com')).rejects.toThrow(
        BrowserNavigationTimeoutError,
      );
    });

    test('throws BrowserNavigationError for any other navigation failure', async () => {
      const goto = jest.fn().mockRejectedValue(new Error('net::ERR_FAILED'));
      const page = { goto } as unknown as Page;
      const service = BrowserService.createInstance();

      await expect(service.navigate(page, 'https://example.com')).rejects.toThrow(
        BrowserNavigationError,
      );
    });
  });

  describe('navigateOrFail', () => {
    test('throws BrowserNavigationError when navigation produces no response', async () => {
      const goto = jest.fn().mockResolvedValue(null);
      const page = { goto } as unknown as Page;
      const service = BrowserService.createInstance();

      await expect(service.navigateOrFail(page, 'https://example.com')).rejects.toThrow(
        BrowserNavigationError,
      );
    });

    test('returns the response when navigation succeeds', async () => {
      const response = {} as Response;
      const goto = jest.fn().mockResolvedValue(response);
      const page = { goto } as unknown as Page;
      const service = BrowserService.createInstance();

      await expect(service.navigateOrFail(page, 'https://example.com')).resolves.toBe(response);
    });
  });

  describe('captureResponse', () => {
    test('resolves with the response matched while the action runs', async () => {
      const response = {} as Response;
      const waitForResponse = jest.fn().mockResolvedValue(response);
      const page = { waitForResponse } as unknown as Page;
      const service = BrowserService.createInstance();
      const action = jest.fn().mockResolvedValue(undefined);

      await expect(service.captureResponse(page, /bulk-route-definitions/, action)).resolves.toBe(
        response,
      );
      expect(action).toHaveBeenCalled();
    });

    test('throws BrowserNavigationTimeoutError when no matching response arrives in time', async () => {
      const waitForResponse = jest.fn().mockRejectedValue(timeoutError());
      const page = { waitForResponse } as unknown as Page;
      const service = BrowserService.createInstance();
      const action = jest.fn().mockResolvedValue(undefined);

      await expect(service.captureResponse(page, /never-matches/, action)).rejects.toThrow(
        BrowserNavigationTimeoutError,
      );
    });

    test('throws BrowserNavigationError for any other capture failure', async () => {
      const waitForResponse = jest.fn().mockRejectedValue(new Error('page closed'));
      const page = { waitForResponse } as unknown as Page;
      const service = BrowserService.createInstance();
      const action = jest.fn().mockResolvedValue(undefined);

      await expect(service.captureResponse(page, /never-matches/, action)).rejects.toThrow(
        BrowserNavigationError,
      );
    });
  });
});
