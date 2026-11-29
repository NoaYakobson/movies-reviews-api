import { NextFunction, Request, Response } from 'express';
import { HttpError } from '../errors/HttpError';

export function notFoundHandler(request: Request, _response: Response, next: NextFunction) {
  next(HttpError.notFound(`Route ${request.method} ${request.originalUrl} not found`));
}
