import type { Page } from 'playwright';
import { mockBrowserService } from '../browser/browser.mocks';
import { LocationService } from './location.service';
import { LocationNotFoundError } from './location.errors';

function fakePage(hrefs: string[]): { page: Page; close: jest.Mock } {
  const close = jest.fn().mockResolvedValue(undefined);
  const page = {
    evaluate: jest.fn().mockResolvedValue(hrefs),
    close,
  } as unknown as Page;
  return { page, close };
}

describe('LocationService', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockBrowserService.navigateOrFail.mockResolvedValue({} as never);
  });

  describe('getPosts', () => {
    test('returns undefined when no post/reel anchors are found', async () => {
      const { page, close } = fakePage(['/accounts/login/?next=%2Fexplore%2Flocations%2F1%2F']);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = LocationService.createInstance(mockBrowserService);

      await expect(service.getPosts('212988663')).resolves.toBeUndefined();
      expect(close).toHaveBeenCalled();
    });

    test('returns posts extracted from anchor hrefs', async () => {
      const { page } = fakePage(['/p/AbCdEf123/', '/reel/DbvqPafyqY-/']);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = LocationService.createInstance(mockBrowserService);

      await expect(service.getPosts('212988663')).resolves.toEqual([
        { shortcode: 'AbCdEf123', type: 'post' },
        { shortcode: 'DbvqPafyqY-', type: 'reel' },
      ]);
    });

    test('respects the limit option', async () => {
      const { page } = fakePage(['/p/AbCdEf123/', '/reel/DbvqPafyqY-/']);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = LocationService.createInstance(mockBrowserService);

      await expect(service.getPosts('212988663', { limit: 1 })).resolves.toEqual([
        { shortcode: 'AbCdEf123', type: 'post' },
      ]);
    });
  });

  describe('getPostsOrFail', () => {
    test('throws LocationNotFoundError when no posts are found', async () => {
      const { page } = fakePage([]);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = LocationService.createInstance(mockBrowserService);

      await expect(service.getPostsOrFail('212988663')).rejects.toThrow(LocationNotFoundError);
    });

    test('returns posts when found', async () => {
      const { page } = fakePage(['/p/AbCdEf123/']);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = LocationService.createInstance(mockBrowserService);

      await expect(service.getPostsOrFail('212988663')).resolves.toEqual([
        { shortcode: 'AbCdEf123', type: 'post' },
      ]);
    });
  });
});
