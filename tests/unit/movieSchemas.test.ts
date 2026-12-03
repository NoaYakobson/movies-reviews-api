import { createMovieSchema, movieQuerySchema, updateMovieSchema } from '../../src/validation/movieSchemas';
import { idParamsSchema } from '../../src/validation/commonSchemas';

const validMovie = {
  title: 'The Dark Knight',
  releaseYear: 2008,
  genres: ['Action', 'Drama'],
  director: 'Christopher Nolan',
  actors: ['Christian Bale', 'Heath Ledger'],
  description: 'Batman faces the Joker.',
};

describe('createMovieSchema', () => {
  it('accepts a valid movie', () => {
    expect(createMovieSchema.parse(validMovie)).toEqual(validMovie);
  });

  it('fills in empty actors and description when they are missing', () => {
    const { actors, description, ...requiredFields } = validMovie;
    expect(createMovieSchema.parse(requiredFields)).toMatchObject({ actors: [], description: '' });
  });

  it.each([
    ['title', { ...validMovie, title: '' }],
    ['releaseYear', { ...validMovie, releaseYear: 1700 }],
    ['releaseYear', { ...validMovie, releaseYear: 2008.5 }],
    ['genres', { ...validMovie, genres: [] }],
    ['director', { ...validMovie, director: undefined }],
  ])('rejects an invalid %s', (field, movie) => {
    const result = createMovieSchema.safeParse(movie);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path[0]).toBe(field);
  });
});

describe('updateMovieSchema', () => {
  it('accepts a partial update', () => {
    expect(updateMovieSchema.parse({ title: 'New title' })).toEqual({ title: 'New title' });
  });

  it('rejects an empty update', () => {
    expect(updateMovieSchema.safeParse({}).success).toBe(false);
  });
});

describe('movieQuerySchema', () => {
  it('uses page 1 and limit 10 by default', () => {
    expect(movieQuerySchema.parse({})).toEqual({ page: 1, limit: 10 });
  });

  it('converts numeric query strings to numbers', () => {
    expect(movieQuerySchema.parse({ page: '2', limit: '5', year: '2008' })).toEqual({
      page: 2,
      limit: 5,
      year: 2008,
    });
  });

  it('rejects a limit above 100', () => {
    expect(movieQuerySchema.safeParse({ limit: '101' }).success).toBe(false);
  });
});

describe('idParamsSchema', () => {
  it('accepts a valid id and rejects a malformed one', () => {
    expect(idParamsSchema.safeParse({ id: '507f1f77bcf86cd799439011' }).success).toBe(true);
    expect(idParamsSchema.safeParse({ id: 'not-an-id' }).success).toBe(false);
  });
});
