import request from 'supertest';
import { Types } from 'mongoose';
import { createApp } from '../../src/app';
import { useTestDatabase } from '../helpers/testDatabase';
import { createAdminSession, createUserSession, UserSession } from '../helpers/authHelpers';

useTestDatabase();

const app = createApp();

const darkKnight = {
  title: 'The Dark Knight',
  releaseYear: 2008,
  genres: ['Action', 'Drama'],
  director: 'Christopher Nolan',
  actors: ['Christian Bale', 'Heath Ledger'],
  description: 'Batman faces the Joker.',
};
const inception = { ...darkKnight, title: 'Inception', releaseYear: 2010, genres: ['Sci-Fi'] };
const titanic = {
  ...darkKnight,
  title: 'Titanic',
  releaseYear: 1997,
  genres: ['Drama', 'Romance'],
  director: 'James Cameron',
  actors: ['Leonardo DiCaprio', 'Kate Winslet'],
};

async function addMovie(session: UserSession, movie: object = darkKnight) {
  const response = await request(app)
    .post('/api/movies')
    .set('Authorization', session.authorizationHeader)
    .send(movie);
  return response.body.movie;
}

describe('Movies API', () => {
  let owner: UserSession;

  beforeEach(async () => {
    owner = await createUserSession(app, 'Owner');
  });

  describe('POST /api/movies', () => {
    it('creates a movie and records who created it', async () => {
      const response = await request(app)
        .post('/api/movies')
        .set('Authorization', owner.authorizationHeader)
        .send(darkKnight);

      expect(response.status).toBe(201);
      expect(response.body.movie).toMatchObject({ ...darkKnight, createdBy: owner.userId });
      expect(response.body.movie.id).toEqual(expect.any(String));
    });

    it('returns 401 without a token', async () => {
      const response = await request(app).post('/api/movies').send(darkKnight);
      expect(response.status).toBe(401);
    });

    it('returns 400 with field details for invalid data', async () => {
      const response = await request(app)
        .post('/api/movies')
        .set('Authorization', owner.authorizationHeader)
        .send({ ...darkKnight, title: '', releaseYear: 'last year' });

      expect(response.status).toBe(400);
      expect(response.body.details).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: 'title' }),
          expect.objectContaining({ field: 'releaseYear' }),
        ]),
      );
    });
  });

  describe('GET /api/movies', () => {
    beforeEach(async () => {
      await addMovie(owner, darkKnight);
      await addMovie(owner, inception);
      await addMovie(owner, titanic);
    });

    async function searchTitles(query: Record<string, string | number>) {
      const response = await request(app).get('/api/movies').query(query);
      expect(response.status).toBe(200);
      return response.body.movies.map((movie: { title: string }) => movie.title).sort();
    }

    it('lists movies without a token, with pagination details', async () => {
      const response = await request(app).get('/api/movies');

      expect(response.status).toBe(200);
      expect(response.body.movies).toHaveLength(3);
      expect(response.body.pagination).toEqual({ page: 1, limit: 10, total: 3, totalPages: 1 });
    });

    it('returns the requested page', async () => {
      const response = await request(app).get('/api/movies').query({ page: 2, limit: 2 });

      expect(response.body.movies).toHaveLength(1);
      expect(response.body.pagination).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
    });

    it('searches by title, ignoring case', async () => {
      await expect(searchTitles({ search: 'DARK' })).resolves.toEqual(['The Dark Knight']);
    });

    it('filters by genre, director, actor and year', async () => {
      await expect(searchTitles({ genre: 'drama' })).resolves.toEqual(['The Dark Knight', 'Titanic']);
      await expect(searchTitles({ director: 'nolan' })).resolves.toEqual(['Inception', 'The Dark Knight']);
      await expect(searchTitles({ actor: 'dicaprio' })).resolves.toEqual(['Titanic']);
      await expect(searchTitles({ year: 2010 })).resolves.toEqual(['Inception']);
    });

    it('combines several filters', async () => {
      await expect(searchTitles({ genre: 'drama', director: 'cameron' })).resolves.toEqual(['Titanic']);
    });

    it('returns 400 for a limit above 100', async () => {
      const response = await request(app).get('/api/movies').query({ limit: 101 });
      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/movies/:id', () => {
    it('returns the movie details without a token', async () => {
      const movie = await addMovie(owner);

      const response = await request(app).get(`/api/movies/${movie.id}`);

      expect(response.status).toBe(200);
      expect(response.body.movie).toMatchObject(darkKnight);
    });

    it('returns 404 for a movie that does not exist', async () => {
      const response = await request(app).get(`/api/movies/${new Types.ObjectId()}`);
      expect(response.status).toBe(404);
    });

    it('returns 400 for a malformed id', async () => {
      const response = await request(app).get('/api/movies/not-an-id');
      expect(response.status).toBe(400);
    });
  });

  describe('PUT /api/movies/:id', () => {
    it('lets the owner update the movie', async () => {
      const movie = await addMovie(owner);

      const response = await request(app)
        .put(`/api/movies/${movie.id}`)
        .set('Authorization', owner.authorizationHeader)
        .send({ title: 'The Dark Knight Rises', releaseYear: 2012 });

      expect(response.status).toBe(200);
      expect(response.body.movie).toMatchObject({
        title: 'The Dark Knight Rises',
        releaseYear: 2012,
        director: darkKnight.director,
      });
    });

    it('returns 403 when another user tries to update the movie', async () => {
      const movie = await addMovie(owner);
      const otherUser = await createUserSession(app, 'Other');

      const response = await request(app)
        .put(`/api/movies/${movie.id}`)
        .set('Authorization', otherUser.authorizationHeader)
        .send({ title: 'Hacked' });

      expect(response.status).toBe(403);
    });

    it('lets an admin update a movie of another user', async () => {
      const movie = await addMovie(owner);
      const admin = await createAdminSession(app);

      const response = await request(app)
        .put(`/api/movies/${movie.id}`)
        .set('Authorization', admin.authorizationHeader)
        .send({ title: 'Fixed by admin' });

      expect(response.status).toBe(200);
      expect(response.body.movie.title).toBe('Fixed by admin');
    });

    it('returns 401 without a token', async () => {
      const movie = await addMovie(owner);
      const response = await request(app).put(`/api/movies/${movie.id}`).send({ title: 'x' });
      expect(response.status).toBe(401);
    });

    it('returns 400 for an empty update', async () => {
      const movie = await addMovie(owner);

      const response = await request(app)
        .put(`/api/movies/${movie.id}`)
        .set('Authorization', owner.authorizationHeader)
        .send({});

      expect(response.status).toBe(400);
    });

    it('returns 404 for a movie that does not exist', async () => {
      const response = await request(app)
        .put(`/api/movies/${new Types.ObjectId()}`)
        .set('Authorization', owner.authorizationHeader)
        .send({ title: 'x' });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/movies/:id', () => {
    it('lets the owner delete the movie', async () => {
      const movie = await addMovie(owner);

      const response = await request(app)
        .delete(`/api/movies/${movie.id}`)
        .set('Authorization', owner.authorizationHeader);

      expect(response.status).toBe(204);
      const getResponse = await request(app).get(`/api/movies/${movie.id}`);
      expect(getResponse.status).toBe(404);
    });

    it('returns 403 when another user tries to delete the movie', async () => {
      const movie = await addMovie(owner);
      const otherUser = await createUserSession(app, 'Other');

      const response = await request(app)
        .delete(`/api/movies/${movie.id}`)
        .set('Authorization', otherUser.authorizationHeader);

      expect(response.status).toBe(403);
    });

    it('lets an admin delete a movie of another user', async () => {
      const movie = await addMovie(owner);
      const admin = await createAdminSession(app);

      const response = await request(app)
        .delete(`/api/movies/${movie.id}`)
        .set('Authorization', admin.authorizationHeader);

      expect(response.status).toBe(204);
    });
  });
});
