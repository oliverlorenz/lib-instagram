import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import type { BrowserService } from '../browser';
import {
  PostMediaDownloadError,
  PostNotFoundError,
  PostVideoDownloadNotSupportedError,
} from './post.errors';
import { PostMapper } from './post.mapper';
import type { PostMediaSnapshot } from './post.types';

const BASE_URL = 'https://www.instagram.com/p/';
const NOT_FOUND_TEXT = "Post isn't available";

export class PostService {
  public static createInstance(browserService: BrowserService): PostService {
    return new PostService(browserService);
  }

  constructor(private readonly browserService: BrowserService) {}

  public async downloadPost(shortcode: string, targetDir: string): Promise<string[] | undefined> {
    const snapshot = await this.loadPostPage(shortcode);
    if (snapshot.notFound) {
      return undefined;
    }
    if (snapshot.hasVideo) {
      throw new PostVideoDownloadNotSupportedError(
        `Post "${shortcode}" contains video, which downloadPost cannot download yet: Instagram serves video as signed, byte-range-chunked CDN requests with no single fetchable file URL.`,
      );
    }

    const imageUrls = PostMapper.resolveImageUrls(snapshot);
    if (imageUrls.length === 0) {
      throw new PostMediaDownloadError(`Post "${shortcode}" has no downloadable image media`);
    }

    await fs.mkdir(targetDir, { recursive: true });
    const filePaths: string[] = [];
    for (const [index, url] of imageUrls.entries()) {
      const filePath = path.join(
        targetDir,
        PostMapper.buildFileName(shortcode, index, imageUrls.length),
      );
      await this.downloadImage(url, filePath);
      filePaths.push(filePath);
    }
    return filePaths;
  }

  public async downloadPostOrFail(shortcode: string, targetDir: string): Promise<string[]> {
    const filePaths = await this.downloadPost(shortcode, targetDir);
    if (!filePaths) {
      throw new PostNotFoundError(`Post "${shortcode}" does not exist or is unavailable`);
    }
    return filePaths;
  }

  private async loadPostPage(shortcode: string): Promise<PostMediaSnapshot> {
    const page = await this.browserService.openPageOrFail();
    try {
      await this.browserService.navigateOrFail(page, `${BASE_URL}${shortcode}/`);
      return await page.evaluate((notFoundText) => {
        const carouselImageUrls = [...document.querySelectorAll('ul li img')]
          .filter((img) => /^photo by/i.test(img.getAttribute('alt') ?? ''))
          .map((img) => img.getAttribute('src'))
          .filter((src): src is string => src !== null);

        return {
          notFound: document.body.innerText.includes(notFoundText),
          hasVideo: document.querySelector('video') !== null,
          ogImageUrl:
            document.querySelector('meta[property="og:image"]')?.getAttribute('content') ?? null,
          carouselImageUrls,
        };
      }, NOT_FOUND_TEXT);
    } finally {
      await page.close();
    }
  }

  private async downloadImage(url: string, filePath: string): Promise<void> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new PostMediaDownloadError(
        `Failed to download image from "${url}": HTTP ${response.status}`,
      );
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    await fs.writeFile(filePath, buffer);
  }
}
