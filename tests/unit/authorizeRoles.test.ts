import { Request, Response } from 'express';
import { authorizeRoles } from '../../src/middleware/authorizeRoles';
import { HttpError } from '../../src/errors/HttpError';

function buildRequest(user?: Request['user']): Request {
  return { user } as Request;
}

describe('authorizeRoles', () => {
  it('lets a user with an allowed role continue', () => {
    const next = jest.fn();
    authorizeRoles('admin')(buildRequest({ id: '1', role: 'admin' }), {} as Response, next);
    expect(next).toHaveBeenCalledWith();
  });

  it('rejects a user without an allowed role with 403', () => {
    const next = jest.fn();
    authorizeRoles('admin')(buildRequest({ id: '1', role: 'user' }), {} as Response, next);
    expect((next.mock.calls[0][0] as HttpError).statusCode).toBe(403);
  });

  it('rejects an unauthenticated request with 401', () => {
    const next = jest.fn();
    authorizeRoles('admin')(buildRequest(), {} as Response, next);
    expect((next.mock.calls[0][0] as HttpError).statusCode).toBe(401);
  });
});
