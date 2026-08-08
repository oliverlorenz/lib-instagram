import { LoginTimeoutError, SessionError, SessionNotAuthenticatedError } from './session.errors';

describe('session errors', () => {
  test('SessionError sets message and is an instance of Error', () => {
    const error = new SessionError('boom');

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('boom');
    expect(error.name).toBe('SessionError');
  });

  test.each([
    [SessionNotAuthenticatedError, 'SessionNotAuthenticatedError'],
    [LoginTimeoutError, 'LoginTimeoutError'],
  ])('%p sets its own name and extends SessionError', (ErrorClass, expectedName) => {
    const error = new ErrorClass('failed');

    expect(error).toBeInstanceOf(SessionError);
    expect(error.name).toBe(expectedName);
    expect(error.message).toBe('failed');
  });
});
