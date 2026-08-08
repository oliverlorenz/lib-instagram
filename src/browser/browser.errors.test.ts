import {
  BrowserError,
  BrowserLaunchError,
  BrowserNavigationError,
  BrowserNavigationTimeoutError,
  BrowserNotLaunchedError,
} from './browser.errors';

describe('browser errors', () => {
  test('BrowserError sets message and is an instance of Error', () => {
    const error = new BrowserError('boom');

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('boom');
    expect(error.name).toBe('BrowserError');
  });

  test.each([
    [BrowserLaunchError, 'BrowserLaunchError'],
    [BrowserNotLaunchedError, 'BrowserNotLaunchedError'],
    [BrowserNavigationError, 'BrowserNavigationError'],
    [BrowserNavigationTimeoutError, 'BrowserNavigationTimeoutError'],
  ])('%p sets its own name and extends BrowserError', (ErrorClass, expectedName) => {
    const error = new ErrorClass('failed');

    expect(error).toBeInstanceOf(BrowserError);
    expect(error.name).toBe(expectedName);
    expect(error.message).toBe('failed');
  });
});
