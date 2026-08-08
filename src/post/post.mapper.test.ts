import { PostMapper } from './post.mapper';
import type { PostMediaSnapshot } from './post.types';

function snapshot(overrides: Partial<PostMediaSnapshot> = {}): PostMediaSnapshot {
  return {
    notFound: false,
    hasVideo: false,
    ogImageUrl: null,
    carouselImageUrls: [],
    ...overrides,
  };
}

describe('PostMapper', () => {
  describe('resolveImageUrls', () => {
    test('prefers carousel image URLs when present', () => {
      const urls = PostMapper.resolveImageUrls(
        snapshot({ carouselImageUrls: ['a.jpg', 'b.jpg'], ogImageUrl: 'cover.jpg' }),
      );

      expect(urls).toEqual(['a.jpg', 'b.jpg']);
    });

    test('falls back to og:image when there is no carousel', () => {
      const urls = PostMapper.resolveImageUrls(snapshot({ ogImageUrl: 'single.jpg' }));

      expect(urls).toEqual(['single.jpg']);
    });

    test('returns an empty array when neither carousel nor og:image is available', () => {
      const urls = PostMapper.resolveImageUrls(snapshot());

      expect(urls).toEqual([]);
    });
  });

  describe('buildFileName', () => {
    test('uses a plain shortcode-based name for a single image', () => {
      expect(PostMapper.buildFileName('AbCdEf123', 0, 1)).toBe('AbCdEf123.jpg');
    });

    test('appends a 1-based index for carousel images', () => {
      expect(PostMapper.buildFileName('AbCdEf123', 0, 2)).toBe('AbCdEf123_1.jpg');
      expect(PostMapper.buildFileName('AbCdEf123', 1, 2)).toBe('AbCdEf123_2.jpg');
    });
  });
});
