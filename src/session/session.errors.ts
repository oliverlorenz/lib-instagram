export class SessionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class SessionNotAuthenticatedError extends SessionError {}

export class LoginTimeoutError extends SessionError {}
