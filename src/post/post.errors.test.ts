import {
  PostError,
  PostMediaDownloadError,
  PostNotFoundError,
  PostVideoDownloadNotSupportedError,
} from './post.errors';

describe('post errors', () => {
  test('PostError sets message and is an instance of Error', () => {
    const error = new PostError('boom');

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('boom');
    expect(error.name).toBe('PostError');
  });

  test.each([
    [PostNotFoundError, 'PostNotFoundError'],
    [PostVideoDownloadNotSupportedError, 'PostVideoDownloadNotSupportedError'],
    [PostMediaDownloadError, 'PostMediaDownloadError'],
  ])('%p sets its own name and extends PostError', (ErrorClass, expectedName) => {
    const error = new ErrorClass('failed');

    expect(error).toBeInstanceOf(PostError);
    expect(error.name).toBe(expectedName);
    expect(error.message).toBe('failed');
  });
});
