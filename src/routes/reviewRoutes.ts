import { Router } from 'express';
import * as reviewController from '../controllers/reviewController';
import { asyncHandler } from '../middleware/asyncHandler';
import { authenticate } from '../middleware/authenticate';
import { validateRequest } from '../middleware/validateRequest';
import { idParamsSchema, movieIdParamsSchema, paginationQuerySchema } from '../validation/commonSchemas';
import { createReviewSchema, updateReviewSchema } from '../validation/reviewSchemas';

export const movieReviewRouter = Router({ mergeParams: true });

movieReviewRouter.get(
  '/',
  validateRequest(movieIdParamsSchema, 'params'),
  validateRequest(paginationQuerySchema, 'query'),
  asyncHandler(reviewController.listMovieReviews),
);

movieReviewRouter.post(
  '/',
  authenticate,
  validateRequest(movieIdParamsSchema, 'params'),
  validateRequest(createReviewSchema),
  asyncHandler(reviewController.createReview),
);

export const reviewRouter = Router();

reviewRouter.get('/:id', validateRequest(idParamsSchema, 'params'), asyncHandler(reviewController.getReview));

reviewRouter.put(
  '/:id',
  authenticate,
  validateRequest(idParamsSchema, 'params'),
  validateRequest(updateReviewSchema),
  asyncHandler(reviewController.updateReview),
);

reviewRouter.delete(
  '/:id',
  authenticate,
  validateRequest(idParamsSchema, 'params'),
  asyncHandler(reviewController.deleteReview),
);
