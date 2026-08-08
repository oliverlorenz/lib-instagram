export class BrowserError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class BrowserLaunchError extends BrowserError {}

export class BrowserNotLaunchedError extends BrowserError {}

export class BrowserNavigationError extends BrowserError {}

export class BrowserNavigationTimeoutError extends BrowserError {}
