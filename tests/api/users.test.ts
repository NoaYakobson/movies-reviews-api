import request from 'supertest';
import { Types } from 'mongoose';
import { createApp } from '../../src/app';
import { useTestDatabase } from '../helpers/testDatabase';
import { createAdminSession, createUserSession, UserSession } from '../helpers/authHelpers';

useTestDatabase();

const app = createApp();

describe('Users API', () => {
  let admin: UserSession;
  let regularUser: UserSession;

  beforeEach(async () => {
    admin = await createAdminSession(app);
    regularUser = await createUserSession(app, 'Regular');
  });

  describe('access control', () => {
    it('returns 401 without a token', async () => {
      const response = await request(app).get('/api/users');
      expect(response.status).toBe(401);
    });

    it('returns 403 for a user who is not an admin', async () => {
      const responses = await Promise.all([
        request(app).get('/api/users').set('Authorization', regularUser.authorizationHeader),
        request(app)
          .patch(`/api/users/${admin.userId}/role`)
          .set('Authorization', regularUser.authorizationHeader)
          .send({ role: 'user' }),
        request(app).delete(`/api/users/${admin.userId}`).set('Authorization', regularUser.authorizationHeader),
      ]);

      expect(responses.map((response) => response.status)).toEqual([403, 403, 403]);
    });
  });

  describe('GET /api/users', () => {
    it('lists users for an admin, without passwords', async () => {
      const response = await request(app).get('/api/users').set('Authorization', admin.authorizationHeader);

      expect(response.status).toBe(200);
      expect(response.body.users).toHaveLength(2);
      expect(response.body.users[0]).not.toHaveProperty('passwordHash');
      expect(response.body.pagination).toEqual({ page: 1, limit: 10, total: 2, totalPages: 1 });
    });
  });

  describe('PATCH /api/users/:id/role', () => {
    it('changes the role, and the new role takes effect right away', async () => {
      const response = await request(app)
        .patch(`/api/users/${regularUser.userId}/role`)
        .set('Authorization', admin.authorizationHeader)
        .send({ role: 'admin' });

      expect(response.status).toBe(200);
      expect(response.body.user.role).toBe('admin');

      const listResponse = await request(app)
        .get('/api/users')
        .set('Authorization', regularUser.authorizationHeader);
      expect(listResponse.status).toBe(200);
    });

    it('returns 400 for an unknown role', async () => {
      const response = await request(app)
        .patch(`/api/users/${regularUser.userId}/role`)
        .set('Authorization', admin.authorizationHeader)
        .send({ role: 'superuser' });

      expect(response.status).toBe(400);
    });

    it('returns 400 when an admin changes their own role', async () => {
      const response = await request(app)
        .patch(`/api/users/${admin.userId}/role`)
        .set('Authorization', admin.authorizationHeader)
        .send({ role: 'user' });

      expect(response.status).toBe(400);
    });

    it('returns 404 for a user that does not exist', async () => {
      const response = await request(app)
        .patch(`/api/users/${new Types.ObjectId()}/role`)
        .set('Authorization', admin.authorizationHeader)
        .send({ role: 'admin' });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/users/:id', () => {
    it('deletes the user and their reviews, keeps their movies, and blocks their token', async () => {
      const movieResponse = await request(app)
        .post('/api/movies')
        .set('Authorization', regularUser.authorizationHeader)
        .send({ title: 'Kept Movie', releaseYear: 2000, genres: ['Drama'], director: 'Someone' });
      const movieId = movieResponse.body.movie.id;
      const reviewResponse = await request(app)
        .post(`/api/movies/${movieId}/reviews`)
        .set('Authorization', regularUser.authorizationHeader)
        .send({ rating: 6 });

      const response = await request(app)
        .delete(`/api/users/${regularUser.userId}`)
        .set('Authorization', admin.authorizationHeader);

      expect(response.status).toBe(204);
      expect((await request(app).get(`/api/reviews/${reviewResponse.body.review.id}`)).status).toBe(404);
      expect((await request(app).get(`/api/movies/${movieId}`)).status).toBe(200);
      expect(
        (await request(app).get('/api/auth/me').set('Authorization', regularUser.authorizationHeader)).status,
      ).toBe(401);
    });

    it('returns 400 when an admin deletes their own account', async () => {
      const response = await request(app)
        .delete(`/api/users/${admin.userId}`)
        .set('Authorization', admin.authorizationHeader);

      expect(response.status).toBe(400);
    });

    it('returns 400 for a malformed id', async () => {
      const response = await request(app)
        .delete('/api/users/not-an-id')
        .set('Authorization', admin.authorizationHeader);

      expect(response.status).toBe(400);
    });
  });
});
