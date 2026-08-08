import type { Profile, ProfileMetaTags, ProfilePost } from './profile.types';

const OG_TITLE_PATTERN = /^(.*) \(@([^)]+)\)/;
const COUNTS_PATTERN =
  /^([\d.,]+[KMB]?)\s+Followers?,\s+([\d.,]+[KMB]?)\s+Following,\s+([\d.,]+[KMB]?)\s+Posts?/i;
const BIOGRAPHY_PATTERN = /on Instagram:\s*"([\s\S]*)"\s*$/;
const POST_HREF_PATTERN = /\/(p|reel)\/([^/]+)\//;
const COUNT_VALUE_PATTERN = /^([\d.]+)([KMB])?$/i;
const ABBREVIATION_MULTIPLIERS: Record<string, number> = {
  K: 1_000,
  M: 1_000_000,
  B: 1_000_000_000,
};

export class ProfileMapper {
  public static fromMetaTags(meta: ProfileMetaTags): Profile | undefined {
    if (meta.ogTitle === null || meta.ogDescription === null) {
      return undefined;
    }

    const titleMatch = OG_TITLE_PATTERN.exec(meta.ogTitle);
    const countsMatch = COUNTS_PATTERN.exec(meta.ogDescription);
    if (titleMatch === null || countsMatch === null) {
      return undefined;
    }

    const biographyMatch =
      meta.metaDescription !== null ? BIOGRAPHY_PATTERN.exec(meta.metaDescription) : null;

    return {
      username: titleMatch[2],
      fullName: titleMatch[1],
      biography: biographyMatch?.[1] ?? '',
      followers: ProfileMapper.parseAbbreviatedCount(countsMatch[1]),
      followees: ProfileMapper.parseAbbreviatedCount(countsMatch[2]),
      mediacount: ProfileMapper.parseAbbreviatedCount(countsMatch[3]),
      isPrivate: meta.isPrivate,
      profilePicUrl: meta.ogImage ?? '',
    };
  }

  public static postsFromAnchorHrefs(hrefs: string[]): ProfilePost[] {
    const seenShortcodes = new Set<string>();
    const posts: ProfilePost[] = [];

    for (const href of hrefs) {
      const match = POST_HREF_PATTERN.exec(href);
      if (match === null) {
        continue;
      }
      const shortcode = match[2];
      if (seenShortcodes.has(shortcode)) {
        continue;
      }
      seenShortcodes.add(shortcode);
      posts.push({ shortcode, type: match[1] === 'reel' ? 'reel' : 'post' });
    }

    return posts;
  }

  private static parseAbbreviatedCount(value: string): number {
    const match = COUNT_VALUE_PATTERN.exec(value.replace(/,/g, ''));
    if (match === null) {
      return 0;
    }
    const base = Number.parseFloat(match[1]);
    const capturedSuffix = match[2] as string | undefined;
    const suffix = capturedSuffix?.toUpperCase();
    const multiplier = suffix !== undefined ? ABBREVIATION_MULTIPLIERS[suffix] : 1;
    return Math.round(base * multiplier);
  }
}
