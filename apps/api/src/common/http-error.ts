/** Error with an HTTP status, turned into a JSON response by the error handler. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly detail?: unknown,
  ) {
    super(message);
  }
}

export const badRequest = (message: string, detail?: unknown) =>
  new HttpError(400, message, detail);
export const unauthorized = (message = "Unauthorized") => new HttpError(401, message);
export const notFound = (message = "Not found") => new HttpError(404, message);
