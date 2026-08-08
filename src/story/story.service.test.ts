import type { Page } from 'playwright';
import { mockBrowserService } from '../browser/browser.mocks';
import { StoryService } from './story.service';
import { StoryViewingNotSupportedError } from './story.errors';
import { ProfileNotFoundError } from '../profile';

const FOUND_HIGHLIGHTS = [
  {
    id: '18142207969557132',
    title: 'creatives',
    coverUrl: 'https://scontent.cdninstagram.com/a.jpg',
  },
  {
    id: '18612622252018257',
    title: '🎤🎶🎸',
    coverUrl: 'https://scontent.cdninstagram.com/b.jpg',
  },
];

const FOUND_SNAPSHOT = {
  notFound: false,
  anchors: [
    {
      href: '/stories/highlights/18142207969557132/',
      title: 'creatives',
      coverUrl: 'https://scontent.cdninstagram.com/a.jpg',
    },
    {
      href: '/stories/highlights/18612622252018257/',
      title: '🎤🎶🎸',
      coverUrl: 'https://scontent.cdninstagram.com/b.jpg',
    },
  ],
};

const NOT_FOUND_SNAPSHOT = {
  notFound: true,
  anchors: [],
};

function fakePage(snapshot: unknown): { page: Page; close: jest.Mock } {
  const close = jest.fn().mockResolvedValue(undefined);
  const page = {
    evaluate: jest.fn().mockResolvedValue(snapshot),
    close,
  } as unknown as Page;
  return { page, close };
}

describe('StoryService', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockBrowserService.navigateOrFail.mockResolvedValue({} as never);
  });

  describe('getHighlights', () => {
    test('returns undefined when the profile does not exist', async () => {
      const { page } = fakePage(NOT_FOUND_SNAPSHOT);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = StoryService.createInstance(mockBrowserService);

      await expect(service.getHighlights('nobody')).resolves.toBeUndefined();
    });

    test('returns highlights and closes the page', async () => {
      const { page, close } = fakePage(FOUND_SNAPSHOT);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = StoryService.createInstance(mockBrowserService);

      await expect(service.getHighlights('instagram')).resolves.toEqual(FOUND_HIGHLIGHTS);
      expect(close).toHaveBeenCalled();
    });

    test('respects the limit option', async () => {
      const { page } = fakePage(FOUND_SNAPSHOT);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = StoryService.createInstance(mockBrowserService);

      await expect(service.getHighlights('instagram', { limit: 1 })).resolves.toEqual([
        FOUND_HIGHLIGHTS[0],
      ]);
    });
  });

  describe('getHighlightsOrFail', () => {
    test('throws ProfileNotFoundError when the profile does not exist', async () => {
      const { page } = fakePage(NOT_FOUND_SNAPSHOT);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = StoryService.createInstance(mockBrowserService);

      await expect(service.getHighlightsOrFail('nobody')).rejects.toThrow(ProfileNotFoundError);
    });

    test('returns highlights when the profile exists', async () => {
      const { page } = fakePage(FOUND_SNAPSHOT);
      mockBrowserService.openPageOrFail.mockResolvedValue(page);
      const service = StoryService.createInstance(mockBrowserService);

      await expect(service.getHighlightsOrFail('instagram')).resolves.toEqual(FOUND_HIGHLIGHTS);
    });
  });

  describe('getStories', () => {
    test('always rejects with StoryViewingNotSupportedError', async () => {
      const service = StoryService.createInstance(mockBrowserService);

      await expect(service.getStories('instagram')).rejects.toThrow(StoryViewingNotSupportedError);
      expect(mockBrowserService.openPageOrFail).not.toHaveBeenCalled();
    });
  });

  describe('getStoriesOrFail', () => {
    test('always rejects with StoryViewingNotSupportedError', async () => {
      const service = StoryService.createInstance(mockBrowserService);

      await expect(service.getStoriesOrFail('instagram')).rejects.toThrow(
        StoryViewingNotSupportedError,
      );
    });
  });
});
