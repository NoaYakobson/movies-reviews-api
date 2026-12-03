import { z } from 'zod';

const FIRST_MOVIE_YEAR = 1888;
const latestAllowedYear = new Date().getFullYear() + 10;

const releaseYearSchema = z.number().int().min(FIRST_MOVIE_YEAR).max(latestAllowedYear);
const optionalSearchText = z.string().trim().min(1).max(100).optional();

const movieFields = {
  title: z.string().trim().min(1).max(200),
  releaseYear: releaseYearSchema,
  genres: z.array(z.string().trim().min(1).max(50)).min(1).max(10),
  director: z.string().trim().min(1).max(100),
  actors: z.array(z.string().trim().min(1).max(100)).max(50).default([]),
  description: z.string().trim().max(2000).default(''),
};

export const createMovieSchema = z.object(movieFields);

export const updateMovieSchema = z
  .object(movieFields)
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'At least one field is required');

export const movieQuerySchema = z.object({
  search: optionalSearchText,
  genre: optionalSearchText,
  director: optionalSearchText,
  actor: optionalSearchText,
  year: z.coerce.number().pipe(releaseYearSchema).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type CreateMovieInput = z.infer<typeof createMovieSchema>;
export type UpdateMovieInput = z.infer<typeof updateMovieSchema>;
export type MovieQuery = z.infer<typeof movieQuerySchema>;
