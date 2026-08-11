export class LocationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class LocationNotFoundError extends LocationError {}
