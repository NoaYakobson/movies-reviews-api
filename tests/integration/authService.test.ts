import { findUserById, loginUser, registerUser } from '../../src/services/authService';
import { UserModel } from '../../src/models/User';
import { verifyAccessToken } from '../../src/utils/accessToken';
import { HttpError } from '../../src/errors/HttpError';
import { useTestDatabase } from '../helpers/testDatabase';

useTestDatabase();

const registration = { name: 'Noa', email: 'noa@example.com', password: 'secret123' };

describe('authService', () => {
  describe('registerUser', () => {
    it('stores a new user with the user role and a hashed password', async () => {
      const { user } = await registerUser(registration);

      const storedUser = await UserModel.findById(user.id).select('+passwordHash');
      expect(storedUser?.role).toBe('user');
      expect(storedUser?.passwordHash).toBeDefined();
      expect(storedUser?.passwordHash).not.toBe(registration.password);
    });

    it('returns a token for the new user', async () => {
      const { user, accessToken } = await registerUser(registration);
      expect(verifyAccessToken(accessToken)).toEqual({ userId: user.id, role: 'user' });
    });

    it('rejects an email that is already registered with 409', async () => {
      await registerUser(registration);
      await expect(registerUser(registration)).rejects.toMatchObject({ statusCode: 409 });
    });
  });

  describe('loginUser', () => {
    beforeEach(() => registerUser(registration));

    it('returns the user and a token for correct credentials', async () => {
      const { user, accessToken } = await loginUser(registration.email, registration.password);
      expect(user.email).toBe(registration.email);
      expect(verifyAccessToken(accessToken)?.userId).toBe(user.id);
    });

    it.each([
      ['a wrong password', registration.email, 'wrong-password'],
      ['an unknown email', 'nobody@example.com', registration.password],
    ])('rejects %s with 401', async (_description, email, password) => {
      const loginAttempt = loginUser(email, password);
      await expect(loginAttempt).rejects.toBeInstanceOf(HttpError);
      await expect(loginAttempt).rejects.toMatchObject({ statusCode: 401 });
    });
  });

  describe('findUserById', () => {
    it('returns the user when it exists', async () => {
      const { user } = await registerUser(registration);
      const foundUser = await findUserById(user.id);
      expect(foundUser?.email).toBe(registration.email);
    });

    it('returns null for an unknown or malformed id', async () => {
      await expect(findUserById('507f1f77bcf86cd799439011')).resolves.toBeNull();
      await expect(findUserById('not-an-id')).resolves.toBeNull();
    });
  });
});
