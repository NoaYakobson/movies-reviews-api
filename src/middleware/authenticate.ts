import { NextFunction, Request, Response } from 'express';
import '../types/express';
import { HttpError } from '../errors/HttpError';
import { findUserById } from '../services/authService';
import { verifyAccessToken } from '../utils/accessToken';

const BEARER_PREFIX = 'Bearer ';

function extractBearerToken(authorizationHeader?: string): string | null {
  if (!authorizationHeader?.startsWith(BEARER_PREFIX)) {
    return null;
  }
  return authorizationHeader.slice(BEARER_PREFIX.length).trim() || null;
}

export async function authenticate(request: Request, _response: Response, next: NextFunction) {
  try {
    const accessToken = extractBearerToken(request.headers.authorization);
    const tokenPayload = accessToken ? verifyAccessToken(accessToken) : null;
    if (!tokenPayload) {
      return next(HttpError.unauthorized());
    }

    const user = await findUserById(tokenPayload.userId);
    if (!user) {
      return next(HttpError.unauthorized());
    }

    request.user = { id: user.id, role: user.role };
    next();
  } catch (error) {
    next(error);
  }
}
