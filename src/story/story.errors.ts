export class StoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class StoryViewingNotSupportedError extends StoryError {}
