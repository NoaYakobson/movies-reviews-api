import { Types } from 'mongoose';
import {
  createReview,
  deleteReview,
  getReviewById,
  listMovieReviews,
  updateReview,
} from '../../src/services/reviewService';
import { createMovie, deleteMovie, getMovieDetails, listMovies } from '../../src/services/movieService';
import { UserModel } from '../../src/models/User';
import { ReviewModel } from '../../src/models/Review';
import { useTestDatabase } from '../helpers/testDatabase';

useTestDatabase();

const movieInput = {
  title: 'The Dark Knight',
  releaseYear: 2008,
  genres: ['Action'],
  director: 'Christopher Nolan',
  actors: [],
  description: '',
};

async function createStoredUser(name: string, role: 'user' | 'admin' = 'user') {
  const user = await UserModel.create({
    name,
    email: `${name.toLowerCase()}@example.com`,
    passwordHash: 'not-used-in-these-tests',
    role,
  });
  return { id: user.id as string, role };
}

describe('reviewService', () => {
  let reviewer: { id: string; role: 'user' | 'admin' };
  let movieId: string;

  beforeEach(async () => {
    reviewer = await createStoredUser('Reviewer');
    const movie = await createMovie(movieInput, reviewer.id);
    movieId = movie.id;
  });

  describe('createReview', () => {
    it('stores the review with its movie and its author', async () => {
      const review = await createReview(movieId, { rating: 8, text: 'Great' }, reviewer.id);

      const storedReview = await ReviewModel.findById(review.id);
      expect(storedReview?.movie.toString()).toBe(movieId);
      expect(storedReview?.user.toString()).toBe(reviewer.id);
      expect(storedReview?.rating).toBe(8);
    });

    it('throws 404 when the movie does not exist', async () => {
      const missingMovieId = new Types.ObjectId().toString();
      await expect(createReview(missingMovieId, { rating: 8, text: '' }, reviewer.id)).rejects.toMatchObject({
        statusCode: 404,
      });
    });

    it('throws 409 when the user already reviewed the movie', async () => {
      await createReview(movieId, { rating: 8, text: '' }, reviewer.id);
      await expect(createReview(movieId, { rating: 3, text: '' }, reviewer.id)).rejects.toMatchObject({
        statusCode: 409,
      });
    });
  });

  describe('listMovieReviews', () => {
    it('returns the reviews of one movie only, with pagination details', async () => {
      const otherMovie = await createMovie({ ...movieInput, title: 'Other' }, reviewer.id);
      const secondReviewer = await createStoredUser('Second');
      await createReview(movieId, { rating: 8, text: '' }, reviewer.id);
      await createReview(movieId, { rating: 6, text: '' }, secondReviewer.id);
      await createReview(otherMovie.id, { rating: 2, text: '' }, reviewer.id);

      const result = await listMovieReviews(movieId, { page: 1, limit: 10 });

      expect(result.reviews.map((review) => review.rating).sort()).toEqual([6, 8]);
      expect(result.pagination).toEqual({ page: 1, limit: 10, total: 2, totalPages: 1 });
    });
  });

  describe('updateReview and deleteReview', () => {
    it('lets the author update the review', async () => {
      const review = await createReview(movieId, { rating: 8, text: 'Great' }, reviewer.id);
      const updatedReview = await updateReview(review.id, { rating: 9 }, reviewer);
      expect(updatedReview.rating).toBe(9);
      expect(updatedReview.text).toBe('Great');
    });

    it('throws 403 when another user tries to change the review', async () => {
      const review = await createReview(movieId, { rating: 8, text: '' }, reviewer.id);
      const otherUser = await createStoredUser('Other');

      await expect(updateReview(review.id, { rating: 1 }, otherUser)).rejects.toMatchObject({ statusCode: 403 });
      await expect(deleteReview(review.id, otherUser)).rejects.toMatchObject({ statusCode: 403 });
    });

    it('lets an admin delete the review of another user', async () => {
      const review = await createReview(movieId, { rating: 8, text: '' }, reviewer.id);
      const admin = await createStoredUser('Admin', 'admin');

      await deleteReview(review.id, admin);

      await expect(getReviewById(review.id)).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  describe('movie rating', () => {
    it('shows no average and zero reviews for a movie without reviews', async () => {
      await expect(getMovieDetails(movieId)).resolves.toMatchObject({ averageRating: null, reviewCount: 0 });
    });

    it('calculates the average rating and the review count', async () => {
      const secondReviewer = await createStoredUser('Second');
      const thirdReviewer = await createStoredUser('Third');
      await createReview(movieId, { rating: 7, text: '' }, reviewer.id);
      await createReview(movieId, { rating: 8, text: '' }, secondReviewer.id);
      await createReview(movieId, { rating: 8, text: '' }, thirdReviewer.id);

      await expect(getMovieDetails(movieId)).resolves.toMatchObject({ averageRating: 7.7, reviewCount: 3 });

      const { movies } = await listMovies({ page: 1, limit: 10 });
      expect(movies[0]).toMatchObject({ averageRating: 7.7, reviewCount: 3 });
    });

    it('deletes the reviews of a deleted movie', async () => {
      await createReview(movieId, { rating: 7, text: '' }, reviewer.id);

      await deleteMovie(movieId, reviewer);

      await expect(ReviewModel.countDocuments({ movie: movieId })).resolves.toBe(0);
    });
  });
});
