import { HttpError } from '../errors/HttpError';
import { ReviewDocument, ReviewModel } from '../models/Review';
import { AuthenticatedUser } from '../types/express';
import { buildPagination, Pagination } from '../utils/pagination';
import { canModifyResource } from '../utils/permissions';
import { PaginationQuery } from '../validation/commonSchemas';
import { CreateReviewInput, UpdateReviewInput } from '../validation/reviewSchemas';
import { getMovieById } from './movieService';

const REVIEW_AUTHOR_FIELDS = 'name';

export interface ReviewList {
  reviews: ReviewDocument[];
  pagination: Pagination;
}

function withAuthor(review: ReviewDocument): Promise<ReviewDocument> {
  return review.populate('user', REVIEW_AUTHOR_FIELDS);
}

export async function createReview(
  movieId: string,
  reviewInput: CreateReviewInput,
  authorId: string,
): Promise<ReviewDocument> {
  await getMovieById(movieId);

  const alreadyReviewed = await ReviewModel.exists({ movie: movieId, user: authorId });
  if (alreadyReviewed) {
    throw HttpError.conflict('You have already reviewed this movie');
  }

  const review = await ReviewModel.create({ ...reviewInput, movie: movieId, user: authorId });
  return withAuthor(review);
}

export async function listMovieReviews(movieId: string, { page, limit }: PaginationQuery): Promise<ReviewList> {
  await getMovieById(movieId);

  const [reviews, total] = await Promise.all([
    ReviewModel.find({ movie: movieId })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('user', REVIEW_AUTHOR_FIELDS),
    ReviewModel.countDocuments({ movie: movieId }),
  ]);

  return { reviews, pagination: buildPagination(page, limit, total) };
}

async function findReview(reviewId: string): Promise<ReviewDocument> {
  const review = await ReviewModel.findById(reviewId);
  if (!review) {
    throw HttpError.notFound('Review not found');
  }
  return review;
}

export async function getReviewById(reviewId: string): Promise<ReviewDocument> {
  return withAuthor(await findReview(reviewId));
}

async function getReviewForModification(reviewId: string, currentUser: AuthenticatedUser) {
  const review = await findReview(reviewId);
  if (!canModifyResource(currentUser, review.user.toString())) {
    throw HttpError.forbidden('Only the author of the review or an admin can change it');
  }
  return review;
}

export async function updateReview(
  reviewId: string,
  changes: UpdateReviewInput,
  currentUser: AuthenticatedUser,
): Promise<ReviewDocument> {
  const review = await getReviewForModification(reviewId, currentUser);
  review.set(changes);
  return withAuthor(await review.save());
}

export async function deleteReview(reviewId: string, currentUser: AuthenticatedUser): Promise<void> {
  const review = await getReviewForModification(reviewId, currentUser);
  await review.deleteOne();
}
