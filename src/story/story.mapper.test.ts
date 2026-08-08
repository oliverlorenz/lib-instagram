import { StoryMapper } from './story.mapper';
import type { RawHighlightAnchor } from './story.mapper';

function anchor(overrides: Partial<RawHighlightAnchor> = {}): RawHighlightAnchor {
  return {
    href: '/stories/highlights/18142207969557132/',
    title: 'creatives',
    coverUrl: 'https://scontent.cdninstagram.com/a.jpg',
    ...overrides,
  };
}

describe('StoryMapper', () => {
  describe('highlightsFromAnchors', () => {
    test('extracts id, title, and cover URL from a highlight anchor', () => {
      const highlights = StoryMapper.highlightsFromAnchors([anchor()]);

      expect(highlights).toEqual([
        {
          id: '18142207969557132',
          title: 'creatives',
          coverUrl: 'https://scontent.cdninstagram.com/a.jpg',
        },
      ]);
    });

    test('preserves cover URL of null when no image was found', () => {
      const highlights = StoryMapper.highlightsFromAnchors([anchor({ coverUrl: null })]);

      expect(highlights[0].coverUrl).toBeNull();
    });

    test('ignores anchors whose href does not match the highlight ID pattern', () => {
      const highlights = StoryMapper.highlightsFromAnchors([anchor({ href: '/accounts/edit/' })]);

      expect(highlights).toEqual([]);
    });

    test('ignores anchors with no href at all', () => {
      const highlights = StoryMapper.highlightsFromAnchors([anchor({ href: null })]);

      expect(highlights).toEqual([]);
    });

    test('defaults title to an empty string when missing', () => {
      const highlights = StoryMapper.highlightsFromAnchors([anchor({ title: null })]);

      expect(highlights[0].title).toBe('');
    });

    test('preserves the order and count of multiple highlights', () => {
      const highlights = StoryMapper.highlightsFromAnchors([
        anchor({ href: '/stories/highlights/111/', title: 'first' }),
        anchor({ href: '/stories/highlights/222/', title: 'second' }),
      ]);

      expect(highlights.map((highlight) => highlight.title)).toEqual(['first', 'second']);
    });
  });
});
