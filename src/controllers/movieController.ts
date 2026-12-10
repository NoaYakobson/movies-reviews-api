import { Request, Response } from 'express';
import * as movieService from '../services/movieService';
import { CreateMovieInput, MovieQuery, UpdateMovieInput } from '../validation/movieSchemas';

export async function listMovies(request: Request, response: Response) {
  const movieList = await movieService.listMovies(request.query as unknown as MovieQuery);
  response.json(movieList);
}

export async function getMovie(request: Request, response: Response) {
  const movie = await movieService.getMovieDetails(request.params.id);
  response.json({ movie });
}

export async function createMovie(request: Request, response: Response) {
  const movie = await movieService.createMovie(request.body as CreateMovieInput, request.user!.id);
  response.status(201).json({ movie });
}

export async function updateMovie(request: Request, response: Response) {
  const movie = await movieService.updateMovie(
    request.params.id,
    request.body as UpdateMovieInput,
    request.user!,
  );
  response.json({ movie });
}

export async function deleteMovie(request: Request, response: Response) {
  await movieService.deleteMovie(request.params.id, request.user!);
  response.status(204).send();
}
