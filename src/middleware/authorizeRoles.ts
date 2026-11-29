import { NextFunction, Request, Response } from 'express';
import '../types/express';
import { HttpError } from '../errors/HttpError';
import { UserRole } from '../models/User';

export function authorizeRoles(...allowedRoles: UserRole[]) {
  return (request: Request, _response: Response, next: NextFunction) => {
    if (!request.user) {
      return next(HttpError.unauthorized());
    }
    if (!allowedRoles.includes(request.user.role)) {
      return next(HttpError.forbidden());
    }
    next();
  };
}
