import { Router } from 'express';
import { getCurrentUser, login, register } from '../controllers/authController';
import { asyncHandler } from '../middleware/asyncHandler';
import { authenticate } from '../middleware/authenticate';
import { validateRequest } from '../middleware/validateRequest';
import { loginSchema, registerSchema } from '../validation/authSchemas';

export const authRouter = Router();

authRouter.post('/register', validateRequest(registerSchema), asyncHandler(register));
authRouter.post('/login', validateRequest(loginSchema), asyncHandler(login));
authRouter.get('/me', authenticate, asyncHandler(getCurrentUser));
