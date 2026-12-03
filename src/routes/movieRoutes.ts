import { Router } from 'express';
import * as movieController from '../controllers/movieController';
import { asyncHandler } from '../middleware/asyncHandler';
import { authenticate } from '../middleware/authenticate';
import { validateRequest } from '../middleware/validateRequest';
import { idParamsSchema } from '../validation/commonSchemas';
import { createMovieSchema, movieQuerySchema, updateMovieSchema } from '../validation/movieSchemas';

export const movieRouter = Router();

movieRouter.get('/', validateRequest(movieQuerySchema, 'query'), asyncHandler(movieController.listMovies));

movieRouter.post(
  '/',
  authenticate,
  validateRequest(createMovieSchema),
  asyncHandler(movieController.createMovie),
);

movieRouter.get('/:id', validateRequest(idParamsSchema, 'params'), asyncHandler(movieController.getMovie));

movieRouter.put(
  '/:id',
  authenticate,
  validateRequest(idParamsSchema, 'params'),
  validateRequest(updateMovieSchema),
  asyncHandler(movieController.updateMovie),
);

movieRouter.delete(
  '/:id',
  authenticate,
  validateRequest(idParamsSchema, 'params'),
  asyncHandler(movieController.deleteMovie),
);
