import { z } from 'zod';

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

export const objectIdSchema = z.string().regex(OBJECT_ID_PATTERN, 'Invalid id');

export const idParamsSchema = z.object({ id: objectIdSchema });
