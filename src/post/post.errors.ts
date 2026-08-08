export class PostError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class PostNotFoundError extends PostError {}

export class PostVideoDownloadNotSupportedError extends PostError {}

export class PostMediaDownloadError extends PostError {}
