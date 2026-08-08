import { ProfileMapper } from './profile.mapper';
import type { ProfileMetaTags } from './profile.types';

function metaTags(overrides: Partial<ProfileMetaTags> = {}): ProfileMetaTags {
  return {
    ogTitle: 'Instagram (@instagram) • Instagram photos and videos',
    ogDescription:
      '686M Followers, 271 Following, 8,550 Posts - See Instagram photos and videos from Instagram (@instagram)',
    ogImage: 'https://scontent.cdninstagram.com/profile.jpg',
    metaDescription:
      '686M Followers, 271 Following, 8,550 Posts - Instagram (@instagram) on Instagram: "Discover what\'s new on Instagram"',
    isPrivate: false,
    ...overrides,
  };
}

describe('ProfileMapper', () => {
  describe('fromMetaTags', () => {
    test('parses a real profile page meta tag snapshot into a Profile', () => {
      const profile = ProfileMapper.fromMetaTags(metaTags());

      expect(profile).toEqual({
        username: 'instagram',
        fullName: 'Instagram',
        biography: "Discover what's new on Instagram",
        followers: 686_000_000,
        followees: 271,
        mediacount: 8550,
        isPrivate: false,
        profilePicUrl: 'https://scontent.cdninstagram.com/profile.jpg',
      });
    });

    test('carries the isPrivate flag through', () => {
      const profile = ProfileMapper.fromMetaTags(metaTags({ isPrivate: true }));

      expect(profile?.isPrivate).toBe(true);
    });

    test('returns undefined when og:title is missing', () => {
      const profile = ProfileMapper.fromMetaTags(metaTags({ ogTitle: null }));

      expect(profile).toBeUndefined();
    });

    test('returns undefined when og:description is missing', () => {
      const profile = ProfileMapper.fromMetaTags(metaTags({ ogDescription: null }));

      expect(profile).toBeUndefined();
    });

    test('returns undefined when og:title does not match the expected pattern', () => {
      const profile = ProfileMapper.fromMetaTags(metaTags({ ogTitle: 'Instagram' }));

      expect(profile).toBeUndefined();
    });

    test('returns undefined when og:description does not match the expected pattern', () => {
      const profile = ProfileMapper.fromMetaTags(
        metaTags({ ogDescription: 'not the right shape' }),
      );

      expect(profile).toBeUndefined();
    });

    test('defaults biography to an empty string when meta description is missing', () => {
      const profile = ProfileMapper.fromMetaTags(metaTags({ metaDescription: null }));

      expect(profile?.biography).toBe('');
    });

    test('defaults biography to an empty string when meta description does not match', () => {
      const profile = ProfileMapper.fromMetaTags(
        metaTags({ metaDescription: 'no biography here' }),
      );

      expect(profile?.biography).toBe('');
    });

    test('defaults profilePicUrl to an empty string when og:image is missing', () => {
      const profile = ProfileMapper.fromMetaTags(metaTags({ ogImage: null }));

      expect(profile?.profilePicUrl).toBe('');
    });

    test('parses plain and comma-formatted counts without an abbreviation suffix', () => {
      const profile = ProfileMapper.fromMetaTags(
        metaTags({
          ogDescription:
            '1,234 Followers, 56 Following, 7 Posts - See Instagram photos and videos from Instagram (@instagram)',
        }),
      );

      expect(profile).toMatchObject({ followers: 1234, followees: 56, mediacount: 7 });
    });
  });

  describe('postsFromAnchorHrefs', () => {
    test('extracts shortcodes and types from post and reel hrefs', () => {
      const posts = ProfileMapper.postsFromAnchorHrefs([
        '/instagram/p/AbCdEf123/',
        '/instagram/reel/DbvqPafyqY-/',
      ]);

      expect(posts).toEqual([
        { shortcode: 'AbCdEf123', type: 'post' },
        { shortcode: 'DbvqPafyqY-', type: 'reel' },
      ]);
    });

    test('ignores hrefs that are not posts or reels', () => {
      const posts = ProfileMapper.postsFromAnchorHrefs([
        '/instagram/',
        '/explore/tags/nature/',
        '/accounts/login/',
      ]);

      expect(posts).toEqual([]);
    });

    test('deduplicates repeated shortcodes', () => {
      const posts = ProfileMapper.postsFromAnchorHrefs([
        '/instagram/p/AbCdEf123/',
        '/p/AbCdEf123/',
      ]);

      expect(posts).toEqual([{ shortcode: 'AbCdEf123', type: 'post' }]);
    });
  });
});
