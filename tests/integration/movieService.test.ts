import { Types } from 'mongoose';
import {
  createMovie,
  deleteMovie,
  getMovieById,
  listMovies,
  updateMovie,
} from '../../src/services/movieService';
import { MovieModel } from '../../src/models/Movie';
import { useTestDatabase } from '../helpers/testDatabase';

useTestDatabase();

const owner = { id: new Types.ObjectId().toString(), role: 'user' as const };
const otherUser = { id: new Types.ObjectId().toString(), role: 'user' as const };
const admin = { id: new Types.ObjectId().toString(), role: 'admin' as const };

const movieInput = {
  title: 'The Dark Knight',
  releaseYear: 2008,
  genres: ['Action', 'Drama'],
  director: 'Christopher Nolan',
  actors: ['Christian Bale', 'Heath Ledger'],
  description: 'Batman faces the Joker.',
};

describe('movieService', () => {
  describe('createMovie', () => {
    it('stores the movie with the id of the user who created it', async () => {
      const movie = await createMovie(movieInput, owner.id);
      const storedMovie = await MovieModel.findById(movie.id);
      expect(storedMovie?.title).toBe(movieInput.title);
      expect(storedMovie?.createdBy.toString()).toBe(owner.id);
    });
  });

  describe('getMovieById', () => {
    it('returns an existing movie', async () => {
      const movie = await createMovie(movieInput, owner.id);
      await expect(getMovieById(movie.id)).resolves.toMatchObject({ title: movieInput.title });
    });

    it('throws 404 for a movie that does not exist', async () => {
      await expect(getMovieById(new Types.ObjectId().toString())).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });

  describe('listMovies', () => {
    beforeEach(async () => {
      await createMovie(movieInput, owner.id);
      await createMovie({ ...movieInput, title: 'Inception', releaseYear: 2010, genres: ['Sci-Fi'] }, owner.id);
      await createMovie(
        { ...movieInput, title: 'Titanic', releaseYear: 1997, director: 'James Cameron', actors: [] },
        owner.id,
      );
    });

    it('filters movies by the search criteria', async () => {
      const result = await listMovies({ director: 'nolan', page: 1, limit: 10 });
      expect(result.movies.map((movie) => movie.title).sort()).toEqual(['Inception', 'The Dark Knight']);
    });

    it('returns one page of results with pagination details', async () => {
      const result = await listMovies({ page: 2, limit: 2 });
      expect(result.movies).toHaveLength(1);
      expect(result.pagination).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
    });
  });

  describe('updateMovie', () => {
    it('lets the owner update the movie', async () => {
      const movie = await createMovie(movieInput, owner.id);
      const updatedMovie = await updateMovie(movie.id, { title: 'Updated' }, owner);
      expect(updatedMovie.title).toBe('Updated');
      expect(updatedMovie.director).toBe(movieInput.director);
    });

    it('lets an admin update a movie of another user', async () => {
      const movie = await createMovie(movieInput, owner.id);
      await expect(updateMovie(movie.id, { title: 'Updated' }, admin)).resolves.toMatchObject({
        title: 'Updated',
      });
    });

    it('throws 403 when another user tries to update the movie', async () => {
      const movie = await createMovie(movieInput, owner.id);
      await expect(updateMovie(movie.id, { title: 'Updated' }, otherUser)).rejects.toMatchObject({
        statusCode: 403,
      });
    });
  });

  describe('deleteMovie', () => {
    it('lets the owner delete the movie', async () => {
      const movie = await createMovie(movieInput, owner.id);
      await deleteMovie(movie.id, owner);
      await expect(MovieModel.findById(movie.id)).resolves.toBeNull();
    });

    it('throws 403 when another user tries to delete the movie', async () => {
      const movie = await createMovie(movieInput, owner.id);
      await expect(deleteMovie(movie.id, otherUser)).rejects.toMatchObject({ statusCode: 403 });
      await expect(MovieModel.findById(movie.id)).resolves.not.toBeNull();
    });
  });
});
