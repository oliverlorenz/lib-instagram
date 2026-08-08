import { StoryError, StoryViewingNotSupportedError } from './story.errors';

describe('story errors', () => {
  test('StoryError sets message and is an instance of Error', () => {
    const error = new StoryError('boom');

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('boom');
    expect(error.name).toBe('StoryError');
  });

  test('StoryViewingNotSupportedError sets its own name and extends StoryError', () => {
    const error = new StoryViewingNotSupportedError('failed');

    expect(error).toBeInstanceOf(StoryError);
    expect(error.name).toBe('StoryViewingNotSupportedError');
    expect(error.message).toBe('failed');
  });
});
