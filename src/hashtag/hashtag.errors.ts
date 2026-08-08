export class HashtagError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class HashtagNotFoundError extends HashtagError {}

export class HashtagLoginRequiredError extends HashtagError {}
