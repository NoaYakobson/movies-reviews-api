import request from 'supertest';
import { createApp } from '../../src/app';
import { useTestDatabase } from '../helpers/testDatabase';

useTestDatabase();

const app = createApp();
const registration = { name: 'Noa', email: 'noa@example.com', password: 'secret123' };

describe('Auth API', () => {
  describe('POST /api/auth/register', () => {
    it('creates a user and returns it with a token, without the password', async () => {
      const response = await request(app).post('/api/auth/register').send(registration);

      expect(response.status).toBe(201);
      expect(response.body.accessToken).toEqual(expect.any(String));
      expect(response.body.user).toEqual({
        id: expect.any(String),
        name: 'Noa',
        email: 'noa@example.com',
        role: 'user',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
    });

    it('ignores a requested admin role', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ ...registration, role: 'admin' });

      expect(response.status).toBe(201);
      expect(response.body.user.role).toBe('user');
    });

    it('returns 409 for an email that is already registered', async () => {
      await request(app).post('/api/auth/register').send(registration);
      const response = await request(app)
        .post('/api/auth/register')
        .send({ ...registration, email: 'NOA@example.com' });

      expect(response.status).toBe(409);
      expect(response.body.error).toEqual(expect.any(String));
    });

    it('returns 400 with field details for invalid data', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ name: '', email: 'not-an-email', password: '123' });

      expect(response.status).toBe(400);
      expect(response.body.details).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: 'name' }),
          expect.objectContaining({ field: 'email' }),
          expect.objectContaining({ field: 'password' }),
        ]),
      );
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(() => request(app).post('/api/auth/register').send(registration));

    it('returns the user and a token for correct credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: registration.email, password: registration.password });

      expect(response.status).toBe(200);
      expect(response.body.accessToken).toEqual(expect.any(String));
      expect(response.body.user.email).toBe(registration.email);
      expect(response.body.user).not.toHaveProperty('passwordHash');
    });

    it('returns 401 for a wrong password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: registration.email, password: 'wrong-password' });

      expect(response.status).toBe(401);
    });

    it('returns 400 when the password is missing', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: registration.email });

      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns the current user for a valid token', async () => {
      const registerResponse = await request(app).post('/api/auth/register').send(registration);

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${registerResponse.body.accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.user.email).toBe(registration.email);
    });

    it('returns 401 without a token', async () => {
      const response = await request(app).get('/api/auth/me');
      expect(response.status).toBe(401);
    });

    it('returns 401 for an invalid token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer not-a-real-token');

      expect(response.status).toBe(401);
    });
  });
});
