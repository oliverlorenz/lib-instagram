import type { BrowserService } from '../browser';
import { ProfileNotFoundError } from './profile.errors';
import { ProfileMapper } from './profile.mapper';
import type { GetPostsOptions, Profile, ProfileMetaTags, ProfilePost } from './profile.types';

const BASE_URL = 'https://www.instagram.com/';
const NOT_FOUND_TEXT = "Profile isn't available";
const PRIVATE_ACCOUNT_TEXT = 'This Account is Private';

type ProfilePageSnapshot = {
  notFound: boolean;
  metaTags: ProfileMetaTags;
  anchorHrefs: string[];
};

export class ProfileService {
  public static createInstance(browserService: BrowserService): ProfileService {
    return new ProfileService(browserService);
  }

  constructor(private readonly browserService: BrowserService) {}

  public async getProfile(username: string): Promise<Profile | undefined> {
    const snapshot = await this.loadProfilePage(username);
    if (snapshot.notFound) {
      return undefined;
    }
    return ProfileMapper.fromMetaTags(snapshot.metaTags);
  }

  public async getProfileOrFail(username: string): Promise<Profile> {
    const profile = await this.getProfile(username);
    if (!profile) {
      throw new ProfileNotFoundError(`Profile "${username}" does not exist or is unavailable`);
    }
    return profile;
  }

  public async getPosts(
    username: string,
    options: GetPostsOptions = {},
  ): Promise<ProfilePost[] | undefined> {
    const snapshot = await this.loadProfilePage(username);
    if (snapshot.notFound) {
      return undefined;
    }
    const posts = ProfileMapper.postsFromAnchorHrefs(snapshot.anchorHrefs);
    return options.limit !== undefined ? posts.slice(0, options.limit) : posts;
  }

  public async getPostsOrFail(
    username: string,
    options: GetPostsOptions = {},
  ): Promise<ProfilePost[]> {
    const posts = await this.getPosts(username, options);
    if (!posts) {
      throw new ProfileNotFoundError(`Profile "${username}" does not exist or is unavailable`);
    }
    return posts;
  }

  private async loadProfilePage(username: string): Promise<ProfilePageSnapshot> {
    const page = await this.browserService.openPageOrFail();
    try {
      await this.browserService.navigateOrFail(page, `${BASE_URL}${username}/`);
      return await page.evaluate(
        ({ notFoundText, privateText }) => {
          const metaContent = (selector: string): string | null =>
            document.querySelector(selector)?.getAttribute('content') ?? null;
          const anchorHrefs = [...document.querySelectorAll('a[href]')]
            .map((anchor) => anchor.getAttribute('href'))
            .filter((href): href is string => href !== null);

          return {
            notFound: document.body.innerText.includes(notFoundText),
            metaTags: {
              ogTitle: metaContent('meta[property="og:title"]'),
              ogDescription: metaContent('meta[property="og:description"]'),
              ogImage: metaContent('meta[property="og:image"]'),
              metaDescription: metaContent('meta[name="description"]'),
              isPrivate: document.body.innerText.includes(privateText),
            },
            anchorHrefs,
          };
        },
        { notFoundText: NOT_FOUND_TEXT, privateText: PRIVATE_ACCOUNT_TEXT },
      );
    } finally {
      await page.close();
    }
  }
}
