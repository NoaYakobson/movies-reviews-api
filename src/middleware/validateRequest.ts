import { NextFunction, Request, Response } from 'express';
import { ZodTypeAny } from 'zod';
import { HttpError } from '../errors/HttpError';

type RequestPart = 'body' | 'params' | 'query';

export function validateRequest(schema: ZodTypeAny, requestPart: RequestPart = 'body') {
  return (request: Request, _response: Response, next: NextFunction) => {
    const result = schema.safeParse(request[requestPart]);

    if (!result.success) {
      const fieldErrors = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(HttpError.badRequest('Validation failed', fieldErrors));
    }

    Object.assign(request, { [requestPart]: result.data });
    next();
  };
}
