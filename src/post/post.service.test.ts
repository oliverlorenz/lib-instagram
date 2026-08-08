import * as fs from 'node:fs/promises';
import type { Page } from 'playwright';
import { mockBrowserService } from '../browser/browser.mocks';
import { PostService } from './post.service';
import {
  PostMediaDownloadError,
  PostNotFoundError,
  PostVideoDownloadNotSupportedError,
} from './post.errors';

jest.mock('node:fs/promises');

const mkdirMock = fs.mkdir as jest.MockedFunction<typeof fs.mkdir>;
const writeFileMock = fs.writeFile as jest.MockedFunction<typeof fs.writeFile>;

const NOT_FOUND_SNAPSHOT = {
  notFound: true,
  hasVideo: false,
  ogImageUrl: null,
  carouselImageUrls: [],
};

const SINGLE_IMAGE_SNAPSHOT = {
  notFound: false,
  hasVideo: false,
  ogImageUrl: 'https://scontent.cdninstagram.com/single.jpg',
  carouselImageUrls: [],
};

const CAROUSEL_SNAPSHOT = {
  notFound: false,
  hasVideo: false,
  ogImageUrl: 'https://scontent.cdninstagram.com/cover.jpg',
  carouselImageUrls: [
    'https://scontent.cdninstagram.com/slide1.jpg',
    'https://scontent.cdninstagram.com/slide2.jpg',
  ],
};

const VIDEO_SNAPSHOT = {
  notFound: false,
  hasVideo: true,
  ogImageUrl: 'https://scontent.cdninstagram.com/cover.jpg',
  carouselImageUrls: [],
};

const NO_MEDIA_SNAPSHOT = {
  notFound: false,
  hasVideo: false,
  ogImageUrl: null,
  carouselImageUrls: [],
};

function fakePage(snapshot: unknown): Page {
  return {
    evaluate: jest.fn().mockResolvedValue(snapshot),
    close: jest.fn().mockResolvedValue(undefined),
  } as unknown as Page;
}

function mockFetchOk(): void {
  jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    status: 200,
    arrayBuffer: () => Promise.resolve(new ArrayBuffer(4)),
  } as Response);
}

describe('PostService', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockBrowserService.navigateOrFail.mockResolvedValue({} as never);
    mkdirMock.mockResolvedValue(undefined);
    writeFileMock.mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('downloadPost', () => {
    test('returns undefined when the post does not exist', async () => {
      mockBrowserService.openPageOrFail.mockResolvedValue(fakePage(NOT_FOUND_SNAPSHOT));
      const service = PostService.createInstance(mockBrowserService);

      await expect(service.downloadPost('nobody', '/tmp/out')).resolves.toBeUndefined();
    });

    test('throws PostVideoDownloadNotSupportedError for video posts', async () => {
      mockBrowserService.openPageOrFail.mockResolvedValue(fakePage(VIDEO_SNAPSHOT));
      const service = PostService.createInstance(mockBrowserService);

      await expect(service.downloadPost('AbCdEf123', '/tmp/out')).rejects.toThrow(
        PostVideoDownloadNotSupportedError,
      );
    });

    test('throws PostMediaDownloadError when no downloadable image is found', async () => {
      mockBrowserService.openPageOrFail.mockResolvedValue(fakePage(NO_MEDIA_SNAPSHOT));
      const service = PostService.createInstance(mockBrowserService);

      await expect(service.downloadPost('AbCdEf123', '/tmp/out')).rejects.toThrow(
        PostMediaDownloadError,
      );
    });

    test('downloads a single image post', async () => {
      mockBrowserService.openPageOrFail.mockResolvedValue(fakePage(SINGLE_IMAGE_SNAPSHOT));
      mockFetchOk();
      const service = PostService.createInstance(mockBrowserService);

      const filePaths = await service.downloadPost('AbCdEf123', '/tmp/out');

      expect(filePaths).toEqual(['/tmp/out/AbCdEf123.jpg']);
      expect(mkdirMock).toHaveBeenCalledWith('/tmp/out', { recursive: true });
      expect(writeFileMock).toHaveBeenCalledTimes(1);
    });

    test('downloads every carousel image with indexed file names', async () => {
      mockBrowserService.openPageOrFail.mockResolvedValue(fakePage(CAROUSEL_SNAPSHOT));
      mockFetchOk();
      const service = PostService.createInstance(mockBrowserService);

      const filePaths = await service.downloadPost('AbCdEf123', '/tmp/out');

      expect(filePaths).toEqual(['/tmp/out/AbCdEf123_1.jpg', '/tmp/out/AbCdEf123_2.jpg']);
      expect(writeFileMock).toHaveBeenCalledTimes(2);
    });

    test('throws PostMediaDownloadError when the image fetch fails', async () => {
      mockBrowserService.openPageOrFail.mockResolvedValue(fakePage(SINGLE_IMAGE_SNAPSHOT));
      jest.spyOn(global, 'fetch').mockResolvedValue({ ok: false, status: 404 } as Response);
      const service = PostService.createInstance(mockBrowserService);

      await expect(service.downloadPost('AbCdEf123', '/tmp/out')).rejects.toThrow(
        PostMediaDownloadError,
      );
    });
  });

  describe('downloadPostOrFail', () => {
    test('throws PostNotFoundError when the post does not exist', async () => {
      mockBrowserService.openPageOrFail.mockResolvedValue(fakePage(NOT_FOUND_SNAPSHOT));
      const service = PostService.createInstance(mockBrowserService);

      await expect(service.downloadPostOrFail('nobody', '/tmp/out')).rejects.toThrow(
        PostNotFoundError,
      );
    });

    test('returns file paths when the post exists', async () => {
      mockBrowserService.openPageOrFail.mockResolvedValue(fakePage(SINGLE_IMAGE_SNAPSHOT));
      mockFetchOk();
      const service = PostService.createInstance(mockBrowserService);

      await expect(service.downloadPostOrFail('AbCdEf123', '/tmp/out')).resolves.toEqual([
        '/tmp/out/AbCdEf123.jpg',
      ]);
    });
  });
});
