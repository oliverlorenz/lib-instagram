import type { BrowserService } from '../browser';
import type { ProfilePost } from '../profile';
import { ProfileMapper } from '../profile';
import { HashtagLoginRequiredError, HashtagNotFoundError } from './hashtag.errors';
import type { GetHashtagPostsOptions } from './hashtag.types';

const BASE_URL = 'https://www.instagram.com/explore/tags/';
const LOGIN_URL_PATTERN = '/accounts/login/';

export class HashtagService {
  public static createInstance(browserService: BrowserService): HashtagService {
    return new HashtagService(browserService);
  }

  constructor(private readonly browserService: BrowserService) {}

  public async getPosts(
    hashtag: string,
    options: GetHashtagPostsOptions = {},
  ): Promise<ProfilePost[] | undefined> {
    const anchorHrefs = await this.loadHashtagAnchorHrefs(hashtag);
    const posts = ProfileMapper.postsFromAnchorHrefs(anchorHrefs);
    if (posts.length === 0) {
      return undefined;
    }
    return options.limit !== undefined ? posts.slice(0, options.limit) : posts;
  }

  public async getPostsOrFail(
    hashtag: string,
    options: GetHashtagPostsOptions = {},
  ): Promise<ProfilePost[]> {
    const posts = await this.getPosts(hashtag, options);
    if (!posts) {
      throw new HashtagNotFoundError(`No posts found for hashtag "${hashtag}"`);
    }
    return posts;
  }

  private async loadHashtagAnchorHrefs(hashtag: string): Promise<string[]> {
    const page = await this.browserService.openPageOrFail();
    try {
      await this.browserService.navigateOrFail(page, `${BASE_URL}${hashtag}/`);
      if (page.url().includes(LOGIN_URL_PATTERN)) {
        throw new HashtagLoginRequiredError(
          `Fetching posts for hashtag "${hashtag}" requires an authenticated session — Instagram redirected to the login page. Log in with SessionService first.`,
        );
      }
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
