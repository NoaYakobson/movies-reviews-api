import { z } from 'zod';
import { MAX_RATING, MIN_RATING } from '../models/Review';

const reviewFields = {
  rating: z.number().int().min(MIN_RATING).max(MAX_RATING),
  text: z.string().trim().max(2000).default(''),
};

export const createReviewSchema = z.object(reviewFields);

export const updateReviewSchema = z
  .object(reviewFields)
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'At least one field is required');

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type UpdateReviewInput = z.infer<typeof updateReviewSchema>;
