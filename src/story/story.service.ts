import type { BrowserService } from '../browser';
import { ProfileNotFoundError } from '../profile';
import { StoryViewingNotSupportedError } from './story.errors';
import { StoryMapper } from './story.mapper';
import type { RawHighlightAnchor } from './story.mapper';
import type { GetHighlightsOptions, Highlight } from './story.types';

const PROFILE_BASE_URL = 'https://www.instagram.com/';
const PROFILE_NOT_FOUND_TEXT = "Profile isn't available";

type HighlightPageSnapshot = {
  notFound: boolean;
  anchors: RawHighlightAnchor[];
};

export class StoryService {
  public static createInstance(browserService: BrowserService): StoryService {
    return new StoryService(browserService);
  }

  constructor(private readonly browserService: BrowserService) {}

  public async getHighlights(
    username: string,
    options: GetHighlightsOptions = {},
  ): Promise<Highlight[] | undefined> {
    const snapshot = await this.loadHighlightAnchors(username);
    if (snapshot.notFound) {
      return undefined;
    }
    const highlights = StoryMapper.highlightsFromAnchors(snapshot.anchors);
    return options.limit !== undefined ? highlights.slice(0, options.limit) : highlights;
  }

  public async getHighlightsOrFail(
    username: string,
    options: GetHighlightsOptions = {},
  ): Promise<Highlight[]> {
    const highlights = await this.getHighlights(username, options);
    if (!highlights) {
      throw new ProfileNotFoundError(`Profile "${username}" does not exist or is unavailable`);
    }
    return highlights;
  }

  public getStories(username: string): Promise<never> {
    return Promise.reject(this.storyViewingNotSupportedError(username));
  }

  public getStoriesOrFail(username: string): Promise<never> {
    return Promise.reject(this.storyViewingNotSupportedError(username));
  }

  private async loadHighlightAnchors(username: string): Promise<HighlightPageSnapshot> {
    const page = await this.browserService.openPageOrFail();
    try {
      await this.browserService.navigateOrFail(page, `${PROFILE_BASE_URL}${username}/`);
      return await page.evaluate((notFoundText) => {
        const anchors = [...document.querySelectorAll('a[href*="/stories/highlights/"]')].map(
          (anchor) => {
            const img = anchor.querySelector('img');
            return {
              href: anchor.getAttribute('href'),
              title: anchor.textContent,
              coverUrl: img === null ? null : img.getAttribute('src'),
            };
          },
        );

        return {
          notFound: document.body.innerText.includes(notFoundText),
          anchors,
        };
      }, PROFILE_NOT_FOUND_TEXT);
    } finally {
      await page.close();
    }
  }

  private storyViewingNotSupportedError(username: string): StoryViewingNotSupportedError {
    return new StoryViewingNotSupportedError(
      `Fetching story content for "${username}" is not supported yet: Instagram serves no story content without an authenticated session, and the authenticated story-viewer DOM structure could not be verified in this environment. Only getHighlights() (title/id/cover, no login required) is currently implemented.`,
    );
  }
}
