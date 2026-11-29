export class HttpError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'HttpError';
  }

  static badRequest(message: string, details?: unknown): HttpError {
    return new HttpError(400, message, details);
  }

  static unauthorized(message = 'Authentication required'): HttpError {
    return new HttpError(401, message);
  }

  static forbidden(message = 'You are not allowed to perform this action'): HttpError {
    return new HttpError(403, message);
  }

  static notFound(message = 'Resource not found'): HttpError {
    return new HttpError(404, message);
  }

  static conflict(message: string): HttpError {
    return new HttpError(409, message);
  }
}
