import { Express } from 'express';
import request from 'supertest';
import { UserModel } from '../../src/models/User';

export interface UserSession {
  userId: string;
  accessToken: string;
  authorizationHeader: string;
}

export async function createUserSession(app: Express, name = 'Noa'): Promise<UserSession> {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name, email: `${name.toLowerCase()}@example.com`, password: 'secret123' });

  return {
    userId: response.body.user.id,
    accessToken: response.body.accessToken,
    authorizationHeader: `Bearer ${response.body.accessToken}`,
  };
}

export async function createAdminSession(app: Express, name = 'Admin'): Promise<UserSession> {
  const session = await createUserSession(app, name);
  await UserModel.updateOne({ _id: session.userId }, { role: 'admin' });
  return session;
}
