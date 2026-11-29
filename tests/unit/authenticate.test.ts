import { Request, Response } from 'express';
import { authenticate } from '../../src/middleware/authenticate';
import { createAccessToken } from '../../src/utils/accessToken';
import { findUserById } from '../../src/services/authService';
import { HttpError } from '../../src/errors/HttpError';

jest.mock('../../src/services/authService');

const mockedFindUserById = jest.mocked(findUserById);
const userId = '507f1f77bcf86cd799439011';

function buildRequest(authorizationHeader?: string): Request {
  return { headers: { authorization: authorizationHeader } } as Request;
}

async function runAuthenticate(request: Request) {
  const next = jest.fn();
  await authenticate(request, {} as Response, next);
  return next;
}

describe('authenticate', () => {
  beforeEach(() => mockedFindUserById.mockReset());

  it('attaches the current user and role to the request', async () => {
    mockedFindUserById.mockResolvedValue({ id: userId, role: 'admin' } as never);
    const request = buildRequest(`Bearer ${createAccessToken({ userId, role: 'user' })}`);

    const next = await runAuthenticate(request);

    expect(next).toHaveBeenCalledWith();
    expect(request.user).toEqual({ id: userId, role: 'admin' });
  });

  it.each([
    ['a missing header', undefined],
    ['a header without the Bearer scheme', 'Token abc'],
    ['an invalid token', 'Bearer not-a-real-token'],
  ])('rejects %s with 401', async (_description, authorizationHeader) => {
    const next = await runAuthenticate(buildRequest(authorizationHeader));
    expect((next.mock.calls[0][0] as HttpError).statusCode).toBe(401);
  });

  it('rejects a valid token of a user that no longer exists with 401', async () => {
    mockedFindUserById.mockResolvedValue(null);
    const request = buildRequest(`Bearer ${createAccessToken({ userId, role: 'user' })}`);

    const next = await runAuthenticate(request);

    expect((next.mock.calls[0][0] as HttpError).statusCode).toBe(401);
  });
});
