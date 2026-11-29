import jwt from 'jsonwebtoken';
import { createAccessToken, verifyAccessToken } from '../../src/utils/accessToken';

describe('access token utilities', () => {
  const tokenPayload = { userId: '507f1f77bcf86cd799439011', role: 'user' as const };

  it('creates a token that verifies back to the same payload', () => {
    const accessToken = createAccessToken(tokenPayload);
    expect(verifyAccessToken(accessToken)).toEqual(tokenPayload);
  });

  it('returns null for a malformed token', () => {
    expect(verifyAccessToken('not-a-real-token')).toBeNull();
  });

  it('returns null for a token signed with a different secret', () => {
    const foreignToken = jwt.sign({ sub: tokenPayload.userId, role: 'admin' }, 'another-secret');
    expect(verifyAccessToken(foreignToken)).toBeNull();
  });

  it('returns null for an expired token', () => {
    const expiredToken = jwt.sign({ sub: tokenPayload.userId, role: 'user' }, 'test-secret', {
      expiresIn: -10,
    });
    expect(verifyAccessToken(expiredToken)).toBeNull();
  });
});
