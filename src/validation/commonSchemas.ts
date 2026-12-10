import { z } from 'zod';

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const MAX_PAGE_SIZE = 100;

export const objectIdSchema = z.string().regex(OBJECT_ID_PATTERN, 'Invalid id');

export const idParamsSchema = z.object({ id: objectIdSchema });

export const movieIdParamsSchema = z.object({ movieId: objectIdSchema });

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(10),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
