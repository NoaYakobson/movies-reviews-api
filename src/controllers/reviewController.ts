import { Request, Response } from 'express';
import * as reviewService from '../services/reviewService';
import { PaginationQuery } from '../validation/commonSchemas';
import { CreateReviewInput, UpdateReviewInput } from '../validation/reviewSchemas';

export async function listMovieReviews(request: Request, response: Response) {
  const reviewList = await reviewService.listMovieReviews(
    request.params.movieId,
    request.query as unknown as PaginationQuery,
  );
  response.json(reviewList);
}

export async function createReview(request: Request, response: Response) {
  const review = await reviewService.createReview(
    request.params.movieId,
    request.body as CreateReviewInput,
    request.user!.id,
  );
  response.status(201).json({ review });
}

export async function getReview(request: Request, response: Response) {
  const review = await reviewService.getReviewById(request.params.id);
  response.json({ review });
}

export async function updateReview(request: Request, response: Response) {
  const review = await reviewService.updateReview(
    request.params.id,
    request.body as UpdateReviewInput,
    request.user!,
  );
  response.json({ review });
}

export async function deleteReview(request: Request, response: Response) {
  await reviewService.deleteReview(request.params.id, request.user!);
  response.status(204).send();
}
