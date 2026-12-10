import { FlattenMaps } from 'mongoose';
import { HttpError } from '../errors/HttpError';
import { Movie, MovieDocument, MovieModel } from '../models/Movie';
import { ReviewModel } from '../models/Review';
import { AuthenticatedUser } from '../types/express';
import { buildPagination, Pagination } from '../utils/pagination';
import { canModifyResource } from '../utils/permissions';
import { MovieRating, summarizeRating } from '../utils/rating';
import { CreateMovieInput, MovieQuery, UpdateMovieInput } from '../validation/movieSchemas';
import { getMovieRatings } from './movieRatingService';
import { buildMovieSearchFilter } from './movieSearchFilter';

type PublicMovie = Movie & { id: string };

export type MovieWithRating = FlattenMaps<PublicMovie> & MovieRating;

export interface MovieList {
  movies: MovieWithRating[];
  pagination: Pagination;
}

async function addRatings(movies: MovieDocument[]): Promise<MovieWithRating[]> {
  const ratingsByMovieId = await getMovieRatings(movies.map((movie) => movie._id));
  return movies.map((movie) => ({
    ...movie.toJSON<PublicMovie>(),
    ...(ratingsByMovieId.get(movie.id) ?? summarizeRating()),
  }));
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

  return { movies: await addRatings(movies), pagination: buildPagination(page, limit, total) };
}

export async function getMovieById(movieId: string): Promise<MovieDocument> {
  const movie = await MovieModel.findById(movieId);
  if (!movie) {
    throw HttpError.notFound('Movie not found');
  }
  return movie;
}

export async function getMovieDetails(movieId: string): Promise<MovieWithRating> {
  const [movieWithRating] = await addRatings([await getMovieById(movieId)]);
  return movieWithRating;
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
  await ReviewModel.deleteMany({ movie: movie._id });
  await movie.deleteOne();
}
