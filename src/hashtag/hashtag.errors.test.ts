import { HashtagError, HashtagLoginRequiredError, HashtagNotFoundError } from './hashtag.errors';

describe('hashtag errors', () => {
  test('HashtagError sets message and is an instance of Error', () => {
    const error = new HashtagError('boom');

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('boom');
    expect(error.name).toBe('HashtagError');
  });

  test.each([
    [HashtagNotFoundError, 'HashtagNotFoundError'],
    [HashtagLoginRequiredError, 'HashtagLoginRequiredError'],
  ])('%p sets its own name and extends HashtagError', (ErrorClass, expectedName) => {
    const error = new ErrorClass('failed');

    expect(error).toBeInstanceOf(HashtagError);
    expect(error.name).toBe(expectedName);
    expect(error.message).toBe('failed');
  });
});
