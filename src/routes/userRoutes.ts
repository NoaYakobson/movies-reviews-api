import { Router } from 'express';
import * as userController from '../controllers/userController';
import { asyncHandler } from '../middleware/asyncHandler';
import { authenticate } from '../middleware/authenticate';
import { authorizeRoles } from '../middleware/authorizeRoles';
import { validateRequest } from '../middleware/validateRequest';
import { idParamsSchema, paginationQuerySchema } from '../validation/commonSchemas';
import { changeRoleSchema } from '../validation/userSchemas';

export const userRouter = Router();

userRouter.use(authenticate, authorizeRoles('admin'));

userRouter.get('/', validateRequest(paginationQuerySchema, 'query'), asyncHandler(userController.listUsers));

userRouter.patch(
  '/:id/role',
  validateRequest(idParamsSchema, 'params'),
  validateRequest(changeRoleSchema),
  asyncHandler(userController.changeUserRole),
);

userRouter.delete('/:id', validateRequest(idParamsSchema, 'params'), asyncHandler(userController.deleteUser));
