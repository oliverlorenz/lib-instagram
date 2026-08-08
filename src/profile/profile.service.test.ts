import type { Page } from 'playwright';
import { mockBrowserService } from '../browser/browser.mocks';
import { ProfileService } from './profile.service';
import { ProfileNotFoundError } from './profile.errors';

const FOUND_SNAPSHOT = {
  notFound: false,
  metaTags: {
    ogTitle: 'Instagram (@instagram) • Instagram photos and videos',
    ogDescription:
      '686M Followers, 271 Following, 8,550 Posts - See Instagram photos and videos from Instagram (@instagram)',
    ogImage: 'https://scontent.cdninstagram.com/profile.jpg',
    metaDescription:
      '686M Followers, 271 Following, 8,550 Posts - Instagram (@instagram) on Instagram: "hi"',
    isPrivate: false,
  },
  anchorHrefs: ['/instagram/p/AbCdEf123/', '/instagram/reel/DbvqPafyqY-/'],
};

const NOT_FOUND_SNAPSHOT = {
  notFound: true,
  metaTags: {
    ogTitle: null,
    ogDescription: null,
    ogImage: null,
    metaDescription: null,
    isPrivate: false,
  },
  anchorHrefs: [],
};

function fakePage(snapshot: unknown): { page: Page; close: jest.Mock } {
  const close = jest.fn().mockResolvedValue(undefined);
  const page = {
    evaluate: jest.fn().mockResolvedValue(snapshot),
    close,
  } as unknown as Page;
  return { page, close };
}

describe('ProfileService', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockBrowserService.navigateOrFail.mockResolvedValue({} as never);
  });

  describe('getProfile', () => {
    test('returns undefined when the profile does not exist', async () => {
      const { page } = fakePage(NOT_FOUND_SNAPSHOT);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = ProfileService.createInstance(mockBrowserService);

      await expect(service.getProfile('nobody')).resolves.toBeUndefined();
    });

    test('returns the mapped profile and closes the page', async () => {
      const { page, close } = fakePage(FOUND_SNAPSHOT);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = ProfileService.createInstance(mockBrowserService);

      const profile = await service.getProfile('instagram');

      expect(profile).toMatchObject({ username: 'instagram', fullName: 'Instagram' });
      expect(close).toHaveBeenCalled();
    });
  });

  describe('getProfileOrFail', () => {
    test('throws ProfileNotFoundError when the profile does not exist', async () => {
      const { page } = fakePage(NOT_FOUND_SNAPSHOT);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = ProfileService.createInstance(mockBrowserService);

      await expect(service.getProfileOrFail('nobody')).rejects.toThrow(ProfileNotFoundError);
    });

    test('returns the profile when it exists', async () => {
      const { page } = fakePage(FOUND_SNAPSHOT);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = ProfileService.createInstance(mockBrowserService);

      await expect(service.getProfileOrFail('instagram')).resolves.toMatchObject({
        username: 'instagram',
      });
    });
  });

  describe('getPosts', () => {
    test('returns undefined when the profile does not exist', async () => {
      const { page } = fakePage(NOT_FOUND_SNAPSHOT);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = ProfileService.createInstance(mockBrowserService);

      await expect(service.getPosts('nobody')).resolves.toBeUndefined();
    });

    test('returns posts extracted from anchor hrefs', async () => {
      const { page } = fakePage(FOUND_SNAPSHOT);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = ProfileService.createInstance(mockBrowserService);

      await expect(service.getPosts('instagram')).resolves.toEqual([
        { shortcode: 'AbCdEf123', type: 'post' },
        { shortcode: 'DbvqPafyqY-', type: 'reel' },
      ]);
    });

    test('respects the limit option', async () => {
      const { page } = fakePage(FOUND_SNAPSHOT);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = ProfileService.createInstance(mockBrowserService);

      await expect(service.getPosts('instagram', { limit: 1 })).resolves.toEqual([
        { shortcode: 'AbCdEf123', type: 'post' },
      ]);
    });
  });

  describe('getPostsOrFail', () => {
    test('throws ProfileNotFoundError when the profile does not exist', async () => {
      const { page } = fakePage(NOT_FOUND_SNAPSHOT);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = ProfileService.createInstance(mockBrowserService);

      await expect(service.getPostsOrFail('nobody')).rejects.toThrow(ProfileNotFoundError);
    });

    test('returns posts when the profile exists', async () => {
      const { page } = fakePage(FOUND_SNAPSHOT);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = ProfileService.createInstance(mockBrowserService);

      await expect(service.getPostsOrFail('instagram')).resolves.toHaveLength(2);
    });
  });
});
