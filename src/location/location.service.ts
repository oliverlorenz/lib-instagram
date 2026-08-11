import type { BrowserService } from '../browser';
import type { ProfilePost } from '../profile';
import { ProfileMapper } from '../profile';
import { LocationNotFoundError } from './location.errors';
import type { GetLocationPostsOptions } from './location.types';

const BASE_URL = 'https://www.instagram.com/explore/locations/';

export class LocationService {
  public static createInstance(browserService: BrowserService): LocationService {
    return new LocationService(browserService);
  }

  constructor(private readonly browserService: BrowserService) {}

  public async getPosts(
    locationId: string,
    options: GetLocationPostsOptions = {},
  ): Promise<ProfilePost[] | undefined> {
    const anchorHrefs = await this.loadLocationAnchorHrefs(locationId);
    const posts = ProfileMapper.postsFromAnchorHrefs(anchorHrefs);
    if (posts.length === 0) {
      return undefined;
    }
    return options.limit !== undefined ? posts.slice(0, options.limit) : posts;
  }

  public async getPostsOrFail(
    locationId: string,
    options: GetLocationPostsOptions = {},
  ): Promise<ProfilePost[]> {
    const posts = await this.getPosts(locationId, options);
    if (!posts) {
      throw new LocationNotFoundError(`No posts found for location "${locationId}"`);
    }
    return posts;
  }

  private async loadLocationAnchorHrefs(locationId: string): Promise<string[]> {
    const page = await this.browserService.openPageOrFail();
    try {
      await this.browserService.navigateOrFail(page, `${BASE_URL}${locationId}/`);
      return await page.evaluate(() =>
        [...document.querySelectorAll('a[href]')]
          .map((anchor) => anchor.getAttribute('href'))
          .filter((href): href is string => href !== null),
      );
    } finally {
      await page.close();
    }
  }
}
