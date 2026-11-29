import { Request, Response } from 'express';
import { HttpError } from '../errors/HttpError';
import { findUserById, loginUser, registerUser } from '../services/authService';
import { LoginInput, RegisterInput } from '../validation/authSchemas';

export async function register(request: Request, response: Response) {
  const authenticationResult = await registerUser(request.body as RegisterInput);
  response.status(201).json(authenticationResult);
}

export async function login(request: Request, response: Response) {
  const { email, password } = request.body as LoginInput;
  const authenticationResult = await loginUser(email, password);
  response.json(authenticationResult);
}

export async function getCurrentUser(request: Request, response: Response) {
  const user = await findUserById(request.user!.id);
  if (!user) {
    throw HttpError.notFound('User not found');
  }
  response.json({ user });
}
