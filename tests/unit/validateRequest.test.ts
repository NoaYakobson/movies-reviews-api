import { Request, Response } from 'express';
import { z } from 'zod';
import { validateRequest } from '../../src/middleware/validateRequest';
import { HttpError } from '../../src/errors/HttpError';

const movieTitleSchema = z.object({ title: z.string().min(1) });

function buildRequest(body: unknown): Request {
  return { body } as Request;
}

describe('validateRequest', () => {
  it('passes a valid body to the next handler', () => {
    const next = jest.fn();
    validateRequest(movieTitleSchema)(buildRequest({ title: 'Inception' }), {} as Response, next);
    expect(next).toHaveBeenCalledWith();
  });

  it('rejects an invalid body with a 400 error and field details', () => {
    const next = jest.fn();
    validateRequest(movieTitleSchema)(buildRequest({ title: '' }), {} as Response, next);

    const error = next.mock.calls[0][0] as HttpError;
    expect(error.statusCode).toBe(400);
    expect(error.details).toEqual([expect.objectContaining({ field: 'title' })]);
  });
});
