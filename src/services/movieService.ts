import { HttpError } from '../errors/HttpError';
import { MovieDocument, MovieModel } from '../models/Movie';
import { AuthenticatedUser } from '../types/express';
import { canModifyResource } from '../utils/permissions';
import { CreateMovieInput, MovieQuery, UpdateMovieInput } from '../validation/movieSchemas';
import { buildMovieSearchFilter } from './movieSearchFilter';

export interface MovieList {
  movies: MovieDocument[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export function createMovie(movieInput: CreateMovieInput, creatorId: string): Promise<MovieDocument> {
  return MovieModel.create({ ...movieInput, createdBy: creatorId });
}

export async function listMovies({ page, limit, ...searchCriteria }: MovieQuery): Promise<MovieList> {
  const filter = buildMovieSearchFilter(searchCriteria);

  const [movies, total] = await Promise.all([
    MovieModel.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    MovieModel.countDocuments(filter),
  ]);

  return { movies, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function getMovieById(movieId: string): Promise<MovieDocument> {
  const movie = await MovieModel.findById(movieId);
  if (!movie) {
    throw HttpError.notFound('Movie not found');
  }
  return movie;
}

async function getMovieForModification(movieId: string, currentUser: AuthenticatedUser) {
  const movie = await getMovieById(movieId);
  if (!canModifyResource(currentUser, movie.createdBy.toString())) {
    throw HttpError.forbidden('Only the creator of the movie or an admin can change it');
  }
  return movie;
}

export async function updateMovie(
  movieId: string,
  changes: UpdateMovieInput,
  currentUser: AuthenticatedUser,
): Promise<MovieDocument> {
  const movie = await getMovieForModification(movieId, currentUser);
  movie.set(changes);
  return movie.save();
}

export async function deleteMovie(movieId: string, currentUser: AuthenticatedUser): Promise<void> {
  const movie = await getMovieForModification(movieId, currentUser);
  await movie.deleteOne();
}
