import type { PostMediaSnapshot } from './post.types';

export class PostMapper {
  public static resolveImageUrls(snapshot: PostMediaSnapshot): string[] {
    if (snapshot.carouselImageUrls.length > 0) {
      return snapshot.carouselImageUrls;
    }
    return snapshot.ogImageUrl !== null ? [snapshot.ogImageUrl] : [];
  }

  public static buildFileName(shortcode: string, index: number, total: number): string {
    return total > 1 ? `${shortcode}_${index + 1}.jpg` : `${shortcode}.jpg`;
  }
}
