import { HttpError } from '../errors/HttpError';
import { ReviewModel } from '../models/Review';
import { UserDocument, UserModel, UserRole } from '../models/User';
import { AuthenticatedUser } from '../types/express';
import { buildPagination, Pagination } from '../utils/pagination';
import { PaginationQuery } from '../validation/commonSchemas';

export interface UserList {
  users: UserDocument[];
  pagination: Pagination;
}

export async function listUsers({ page, limit }: PaginationQuery): Promise<UserList> {
  const [users, total] = await Promise.all([
    UserModel.find()
      .sort({ createdAt: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    UserModel.countDocuments(),
  ]);

  return { users, pagination: buildPagination(page, limit, total) };
}

async function getOtherUser(userId: string, currentUser: AuthenticatedUser, actionDescription: string) {
  if (userId === currentUser.id) {
    throw HttpError.badRequest(`You cannot ${actionDescription}`);
  }

  const user = await UserModel.findById(userId);
  if (!user) {
    throw HttpError.notFound('User not found');
  }
  return user;
}

export async function changeUserRole(
  userId: string,
  role: UserRole,
  currentUser: AuthenticatedUser,
): Promise<UserDocument> {
  const user = await getOtherUser(userId, currentUser, 'change your own role');
  user.role = role;
  return user.save();
}

export async function deleteUser(userId: string, currentUser: AuthenticatedUser): Promise<void> {
  const user = await getOtherUser(userId, currentUser, 'delete your own account');
  await ReviewModel.deleteMany({ user: user._id });
  await user.deleteOne();
}

export async function promoteUserToAdminByEmail(email: string): Promise<UserDocument> {
  const user = await UserModel.findOneAndUpdate(
    { email: email.trim().toLowerCase() },
    { role: 'admin' },
    { new: true },
  );
  if (!user) {
    throw HttpError.notFound(`No user is registered with the email ${email}`);
  }
  return user;
}
