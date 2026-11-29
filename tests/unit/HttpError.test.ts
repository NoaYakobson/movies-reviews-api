import { HttpError } from '../../src/errors/HttpError';

describe('HttpError', () => {
  it.each([
    [HttpError.badRequest('Invalid input'), 400],
    [HttpError.unauthorized(), 401],
    [HttpError.forbidden(), 403],
    [HttpError.notFound(), 404],
    [HttpError.conflict('Already exists'), 409],
  ])('creates an error with the matching status code', (error, expectedStatusCode) => {
    expect(error).toBeInstanceOf(HttpError);
    expect(error.statusCode).toBe(expectedStatusCode);
  });

  it('keeps the validation details', () => {
    const details = [{ field: 'title', message: 'Required' }];
    const error = HttpError.badRequest('Validation failed', details);
    expect(error.details).toEqual(details);
  });
});
