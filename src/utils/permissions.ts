import { AuthenticatedUser } from '../types/express';

export function canModifyResource(user: AuthenticatedUser, ownerId: string): boolean {
  return user.role === 'admin' || user.id === ownerId;
}
