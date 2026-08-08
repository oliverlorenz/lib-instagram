import type { Highlight } from './story.types';

const HIGHLIGHT_ID_PATTERN = /\/stories\/highlights\/(\d+)\//;

export type RawHighlightAnchor = {
  href: string | null;
  title: string | null;
  coverUrl: string | null;
};

export class StoryMapper {
  public static highlightsFromAnchors(anchors: RawHighlightAnchor[]): Highlight[] {
    const highlights: Highlight[] = [];
    for (const anchor of anchors) {
      if (anchor.href === null) {
        continue;
      }
      const idMatch = HIGHLIGHT_ID_PATTERN.exec(anchor.href);
      if (idMatch === null) {
        continue;
      }
      highlights.push({
        id: idMatch[1],
        title: anchor.title ?? '',
        coverUrl: anchor.coverUrl,
      });
    }
    return highlights;
  }
}
