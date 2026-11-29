import { isValidObjectId } from 'mongoose';
import { HttpError } from '../errors/HttpError';
import { UserDocument, UserModel } from '../models/User';
import { createAccessToken } from '../utils/accessToken';
import { hashPassword, verifyPassword } from '../utils/password';
import { RegisterInput } from '../validation/authSchemas';

export interface AuthenticationResult {
  user: UserDocument;
  accessToken: string;
}

function buildAuthenticationResult(user: UserDocument): AuthenticationResult {
  return { user, accessToken: createAccessToken({ userId: user.id, role: user.role }) };
}

export async function registerUser({ name, email, password }: RegisterInput): Promise<AuthenticationResult> {
  const emailIsTaken = await UserModel.exists({ email });
  if (emailIsTaken) {
    throw HttpError.conflict('Email is already registered');
  }

  const user = await UserModel.create({ name, email, passwordHash: await hashPassword(password) });
  return buildAuthenticationResult(user);
}

export async function loginUser(email: string, password: string): Promise<AuthenticationResult> {
  const user = await UserModel.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  const passwordIsCorrect = user !== null && (await verifyPassword(password, user.passwordHash));

  if (!user || !passwordIsCorrect) {
    throw HttpError.unauthorized('Invalid email or password');
  }

  return buildAuthenticationResult(user);
}

export async function findUserById(userId: string): Promise<UserDocument | null> {
  if (!isValidObjectId(userId)) {
    return null;
  }
  return UserModel.findById(userId);
}
