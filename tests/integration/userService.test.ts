import { Types } from 'mongoose';
import {
  changeUserRole,
  deleteUser,
  listUsers,
  promoteUserToAdminByEmail,
} from '../../src/services/userService';
import { UserModel } from '../../src/models/User';
import { MovieModel } from '../../src/models/Movie';
import { ReviewModel } from '../../src/models/Review';
import { useTestDatabase } from '../helpers/testDatabase';

useTestDatabase();

async function createStoredUser(name: string, role: 'user' | 'admin' = 'user') {
  const user = await UserModel.create({
    name,
    email: `${name.toLowerCase()}@example.com`,
    passwordHash: 'not-used-in-these-tests',
    role,
  });
  return { id: user.id as string, role };
}

describe('userService', () => {
  let admin: { id: string; role: 'user' | 'admin' };

  beforeEach(async () => {
    admin = await createStoredUser('Admin', 'admin');
  });

  describe('listUsers', () => {
    it('returns one page of users with pagination details', async () => {
      await createStoredUser('First');
      await createStoredUser('Second');

      const result = await listUsers({ page: 1, limit: 2 });

      expect(result.users).toHaveLength(2);
      expect(result.pagination).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });
    });
  });

  describe('changeUserRole', () => {
    it('changes the role of another user', async () => {
      const user = await createStoredUser('Regular');

      const updatedUser = await changeUserRole(user.id, 'admin', admin);

      expect(updatedUser.role).toBe('admin');
      await expect(UserModel.findById(user.id)).resolves.toMatchObject({ role: 'admin' });
    });

    it('throws 400 when an admin tries to change their own role', async () => {
      await expect(changeUserRole(admin.id, 'user', admin)).rejects.toMatchObject({ statusCode: 400 });
    });

    it('throws 404 for a user that does not exist', async () => {
      await expect(changeUserRole(new Types.ObjectId().toString(), 'admin', admin)).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });

  describe('deleteUser', () => {
    it('deletes the user and their reviews but keeps their movies', async () => {
      const user = await createStoredUser('Regular');
      const movie = await MovieModel.create({
        title: 'Kept Movie',
        releaseYear: 2000,
        genres: ['Drama'],
        director: 'Someone',
        createdBy: user.id,
      });
      await ReviewModel.create({ movie: movie.id, user: user.id, rating: 5 });

      await deleteUser(user.id, admin);

      await expect(UserModel.findById(user.id)).resolves.toBeNull();
      await expect(ReviewModel.countDocuments({ user: user.id })).resolves.toBe(0);
      await expect(MovieModel.findById(movie.id)).resolves.not.toBeNull();
    });

    it('throws 400 when an admin tries to delete their own account', async () => {
      await expect(deleteUser(admin.id, admin)).rejects.toMatchObject({ statusCode: 400 });
    });

    it('throws 404 for a user that does not exist', async () => {
      await expect(deleteUser(new Types.ObjectId().toString(), admin)).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });

  describe('promoteUserToAdminByEmail', () => {
    it('makes the user with that email an admin, ignoring case', async () => {
      const user = await createStoredUser('Regular');

      await promoteUserToAdminByEmail('REGULAR@example.com');

      await expect(UserModel.findById(user.id)).resolves.toMatchObject({ role: 'admin' });
    });

    it('throws 404 when no user has that email', async () => {
      await expect(promoteUserToAdminByEmail('nobody@example.com')).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });
});
