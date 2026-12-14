import { Request, Response } from 'express';
import * as userService from '../services/userService';
import { PaginationQuery } from '../validation/commonSchemas';
import { ChangeRoleInput } from '../validation/userSchemas';

export async function listUsers(request: Request, response: Response) {
  const userList = await userService.listUsers(request.query as unknown as PaginationQuery);
  response.json(userList);
}

export async function changeUserRole(request: Request, response: Response) {
  const { role } = request.body as ChangeRoleInput;
  const user = await userService.changeUserRole(request.params.id, role, request.user!);
  response.json({ user });
}

export async function deleteUser(request: Request, response: Response) {
  await userService.deleteUser(request.params.id, request.user!);
  response.status(204).send();
}
