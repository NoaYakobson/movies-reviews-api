import { FilterQuery } from 'mongoose';
import { Movie } from '../models/Movie';
import { MovieQuery } from '../validation/movieSchemas';

export type MovieSearchCriteria = Partial<Pick<MovieQuery, 'search' | 'genre' | 'director' | 'actor' | 'year'>>;

function escapeRegularExpression(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsIgnoringCase(text: string): RegExp {
  return new RegExp(escapeRegularExpression(text), 'i');
}

function equalsIgnoringCase(text: string): RegExp {
  return new RegExp(`^${escapeRegularExpression(text)}$`, 'i');
}

export function buildMovieSearchFilter({ search, genre, director, actor, year }: MovieSearchCriteria) {
  const filter: FilterQuery<Movie> = {};

  if (search) filter.title = containsIgnoringCase(search);
  if (genre) filter.genres = equalsIgnoringCase(genre);
  if (director) filter.director = containsIgnoringCase(director);
  if (actor) filter.actors = containsIgnoringCase(actor);
  if (year) filter.releaseYear = year;

  return filter;
}
