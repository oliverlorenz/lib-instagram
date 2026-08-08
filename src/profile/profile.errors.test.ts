import { ProfileError, ProfileNotFoundError } from './profile.errors';

describe('profile errors', () => {
  test('ProfileError sets message and is an instance of Error', () => {
    const error = new ProfileError('boom');

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('boom');
    expect(error.name).toBe('ProfileError');
  });

  test('ProfileNotFoundError sets its own name and extends ProfileError', () => {
    const error = new ProfileNotFoundError('not found');

    expect(error).toBeInstanceOf(ProfileError);
    expect(error.name).toBe('ProfileNotFoundError');
    expect(error.message).toBe('not found');
  });
});
