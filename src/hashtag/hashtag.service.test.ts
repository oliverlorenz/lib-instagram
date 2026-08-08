import type { Page } from 'playwright';
import { mockBrowserService } from '../browser/browser.mocks';
import { HashtagService } from './hashtag.service';
import { HashtagLoginRequiredError, HashtagNotFoundError } from './hashtag.errors';

function fakePage(url: string, hrefs: string[]): { page: Page; close: jest.Mock } {
  const close = jest.fn().mockResolvedValue(undefined);
  const page = {
    url: jest.fn().mockReturnValue(url),
    evaluate: jest.fn().mockResolvedValue(hrefs),
    close,
  } as unknown as Page;
  return { page, close };
}

describe('HashtagService', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockBrowserService.navigateOrFail.mockResolvedValue({} as never);
  });

  describe('getPosts', () => {
    test('throws HashtagLoginRequiredError when redirected to the login page', async () => {
      const { page, close } = fakePage('https://www.instagram.com/accounts/login/', []);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = HashtagService.createInstance(mockBrowserService);

      await expect(service.getPosts('nature')).rejects.toThrow(HashtagLoginRequiredError);
      expect(close).toHaveBeenCalled();
    });

    test('returns undefined when no post/reel anchors are found', async () => {
      const { page } = fakePage('https://www.instagram.com/explore/tags/nature/', [
        '/accounts/edit/',
      ]);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = HashtagService.createInstance(mockBrowserService);

      await expect(service.getPosts('nature')).resolves.toBeUndefined();
    });

    test('returns posts extracted from anchor hrefs', async () => {
      const { page } = fakePage('https://www.instagram.com/explore/tags/nature/', [
        '/p/AbCdEf123/',
        '/reel/DbvqPafyqY-/',
      ]);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = HashtagService.createInstance(mockBrowserService);

      await expect(service.getPosts('nature')).resolves.toEqual([
        { shortcode: 'AbCdEf123', type: 'post' },
        { shortcode: 'DbvqPafyqY-', type: 'reel' },
      ]);
    });

    test('respects the limit option', async () => {
      const { page } = fakePage('https://www.instagram.com/explore/tags/nature/', [
        '/p/AbCdEf123/',
        '/reel/DbvqPafyqY-/',
      ]);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = HashtagService.createInstance(mockBrowserService);

      await expect(service.getPosts('nature', { limit: 1 })).resolves.toEqual([
        { shortcode: 'AbCdEf123', type: 'post' },
      ]);
    });
  });

  describe('getPostsOrFail', () => {
    test('throws HashtagNotFoundError when no posts are found', async () => {
      const { page } = fakePage('https://www.instagram.com/explore/tags/nature/', []);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = HashtagService.createInstance(mockBrowserService);

      await expect(service.getPostsOrFail('nature')).rejects.toThrow(HashtagNotFoundError);
    });

    test('propagates HashtagLoginRequiredError rather than treating it as not-found', async () => {
      const { page } = fakePage('https://www.instagram.com/accounts/login/', []);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = HashtagService.createInstance(mockBrowserService);

      await expect(service.getPostsOrFail('nature')).rejects.toThrow(HashtagLoginRequiredError);
    });

    test('returns posts when found', async () => {
      const { page } = fakePage('https://www.instagram.com/explore/tags/nature/', [
        '/p/AbCdEf123/',
      ]);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = HashtagService.createInstance(mockBrowserService);

      await expect(service.getPostsOrFail('nature')).resolves.toEqual([
        { shortcode: 'AbCdEf123', type: 'post' },
      ]);
    });
  });
});
