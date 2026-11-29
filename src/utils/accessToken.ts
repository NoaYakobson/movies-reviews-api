import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { USER_ROLES, UserRole } from '../models/User';

export interface AccessTokenPayload {
  userId: string;
  role: UserRole;
}

export function createAccessToken({ userId, role }: AccessTokenPayload): string {
  const signOptions = { subject: userId, expiresIn: env.jwtExpiresIn } as SignOptions;
  return jwt.sign({ role }, env.jwtSecret, signOptions);
}

export function verifyAccessToken(accessToken: string): AccessTokenPayload | null {
  try {
    const decodedToken = jwt.verify(accessToken, env.jwtSecret);
    if (typeof decodedToken === 'string' || !decodedToken.sub) {
      return null;
    }
    if (!USER_ROLES.includes(decodedToken.role)) {
      return null;
    }
    return { userId: decodedToken.sub, role: decodedToken.role };
  } catch {
    return null;
  }
}
