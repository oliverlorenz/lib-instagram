import { LocationError, LocationNotFoundError } from './location.errors';

describe('location errors', () => {
  test('LocationError sets message and is an instance of Error', () => {
    const error = new LocationError('boom');

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('boom');
    expect(error.name).toBe('LocationError');
  });

  test('LocationNotFoundError sets its own name and extends LocationError', () => {
    const error = new LocationNotFoundError('failed');

    expect(error).toBeInstanceOf(LocationError);
    expect(error.name).toBe('LocationNotFoundError');
    expect(error.message).toBe('failed');
  });
});
