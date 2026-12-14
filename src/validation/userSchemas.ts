import { z } from 'zod';
import { USER_ROLES } from '../models/User';

export const changeRoleSchema = z.object({ role: z.enum(USER_ROLES) });

export type ChangeRoleInput = z.infer<typeof changeRoleSchema>;
