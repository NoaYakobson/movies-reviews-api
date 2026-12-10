import request from 'supertest';
import { Types } from 'mongoose';
import { createApp } from '../../src/app';
import { useTestDatabase } from '../helpers/testDatabase';
import { createAdminSession, createUserSession, UserSession } from '../helpers/authHelpers';

useTestDatabase();

const app = createApp();

const movieData = {
  title: 'The Dark Knight',
  releaseYear: 2008,
  genres: ['Action'],
  director: 'Christopher Nolan',
};

describe('Reviews API', () => {
  let reviewer: UserSession;
  let movieId: string;

  function addReview(session: UserSession, review: object = { rating: 8, text: 'Great' }, targetMovieId = movieId) {
    return request(app)
      .post(`/api/movies/${targetMovieId}/reviews`)
      .set('Authorization', session.authorizationHeader)
      .send(review);
  }

  beforeEach(async () => {
    const movieOwner = await createUserSession(app, 'Owner');
    reviewer = await createUserSession(app, 'Reviewer');
    const movieResponse = await request(app)
      .post('/api/movies')
      .set('Authorization', movieOwner.authorizationHeader)
      .send(movieData);
    movieId = movieResponse.body.movie.id;
  });

  describe('POST /api/movies/:movieId/reviews', () => {
    it('creates a review with its movie and author name', async () => {
      const response = await addReview(reviewer);

      expect(response.status).toBe(201);
      expect(response.body.review).toMatchObject({
        id: expect.any(String),
        movie: movieId,
        user: { id: reviewer.userId, name: 'Reviewer' },
        rating: 8,
        text: 'Great',
      });
    });

    it('returns 401 without a token', async () => {
      const response = await request(app).post(`/api/movies/${movieId}/reviews`).send({ rating: 8 });
      expect(response.status).toBe(401);
    });

    it('returns 404 when the movie does not exist', async () => {
      const response = await addReview(reviewer, { rating: 8 }, new Types.ObjectId().toString());
      expect(response.status).toBe(404);
    });

    it('returns 409 when the user already reviewed the movie', async () => {
      await addReview(reviewer);
      const response = await addReview(reviewer, { rating: 2 });
      expect(response.status).toBe(409);
    });

    it.each([0, 11, 7.5])('returns 400 for the rating %p', async (rating) => {
      const response = await addReview(reviewer, { rating });
      expect(response.status).toBe(400);
      expect(response.body.details).toEqual([expect.objectContaining({ field: 'rating' })]);
    });
  });

  describe('GET /api/movies/:movieId/reviews', () => {
    it('lists the reviews of a movie without a token', async () => {
      await addReview(reviewer);

      const response = await request(app).get(`/api/movies/${movieId}/reviews`);

      expect(response.status).toBe(200);
      expect(response.body.reviews).toHaveLength(1);
      expect(response.body.reviews[0].user.name).toBe('Reviewer');
      expect(response.body.pagination).toEqual({ page: 1, limit: 10, total: 1, totalPages: 1 });
    });

    it('returns 404 when the movie does not exist', async () => {
      const response = await request(app).get(`/api/movies/${new Types.ObjectId()}/reviews`);
      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/reviews/:id', () => {
    it('returns a single review', async () => {
      const { body } = await addReview(reviewer);

      const response = await request(app).get(`/api/reviews/${body.review.id}`);

      expect(response.status).toBe(200);
      expect(response.body.review.rating).toBe(8);
    });

    it('returns 404 for a review that does not exist', async () => {
      const response = await request(app).get(`/api/reviews/${new Types.ObjectId()}`);
      expect(response.status).toBe(404);
    });

    it('returns 400 for a malformed id', async () => {
      const response = await request(app).get('/api/reviews/not-an-id');
      expect(response.status).toBe(400);
    });
  });

  describe('PUT /api/reviews/:id', () => {
    it('lets the author update the review', async () => {
      const { body } = await addReview(reviewer);

      const response = await request(app)
        .put(`/api/reviews/${body.review.id}`)
        .set('Authorization', reviewer.authorizationHeader)
        .send({ rating: 10 });

      expect(response.status).toBe(200);
      expect(response.body.review).toMatchObject({ rating: 10, text: 'Great' });
    });

    it('returns 403 when another user tries to update the review', async () => {
      const { body } = await addReview(reviewer);
      const otherUser = await createUserSession(app, 'Other');

      const response = await request(app)
        .put(`/api/reviews/${body.review.id}`)
        .set('Authorization', otherUser.authorizationHeader)
        .send({ rating: 1 });

      expect(response.status).toBe(403);
    });

    it('lets an admin update the review of another user', async () => {
      const { body } = await addReview(reviewer);
      const admin = await createAdminSession(app);

      const response = await request(app)
        .put(`/api/reviews/${body.review.id}`)
        .set('Authorization', admin.authorizationHeader)
        .send({ text: 'Edited by admin' });

      expect(response.status).toBe(200);
    });

    it('returns 400 for an empty update', async () => {
      const { body } = await addReview(reviewer);

      const response = await request(app)
        .put(`/api/reviews/${body.review.id}`)
        .set('Authorization', reviewer.authorizationHeader)
        .send({});

      expect(response.status).toBe(400);
    });
  });

  describe('DELETE /api/reviews/:id', () => {
    it('lets the author delete the review', async () => {
      const { body } = await addReview(reviewer);

      const response = await request(app)
        .delete(`/api/reviews/${body.review.id}`)
        .set('Authorization', reviewer.authorizationHeader);

      expect(response.status).toBe(204);
      const getResponse = await request(app).get(`/api/reviews/${body.review.id}`);
      expect(getResponse.status).toBe(404);
    });

    it('returns 403 when another user tries to delete the review', async () => {
      const { body } = await addReview(reviewer);
      const otherUser = await createUserSession(app, 'Other');

      const response = await request(app)
        .delete(`/api/reviews/${body.review.id}`)
        .set('Authorization', otherUser.authorizationHeader);

      expect(response.status).toBe(403);
    });

    it('returns 401 without a token', async () => {
      const { body } = await addReview(reviewer);
      const response = await request(app).delete(`/api/reviews/${body.review.id}`);
      expect(response.status).toBe(401);
    });
  });

  describe('movie rating', () => {
    async function getMovieRating() {
      const detailsResponse = await request(app).get(`/api/movies/${movieId}`);
      return {
        averageRating: detailsResponse.body.movie.averageRating,
        reviewCount: detailsResponse.body.movie.reviewCount,
      };
    }

    it('shows no average and zero reviews for a movie without reviews', async () => {
      await expect(getMovieRating()).resolves.toEqual({ averageRating: null, reviewCount: 0 });
    });

    it('shows the rounded average and the review count in the details and in the list', async () => {
      const secondReviewer = await createUserSession(app, 'Second');
      const thirdReviewer = await createUserSession(app, 'Third');
      await addReview(reviewer, { rating: 7 });
      await addReview(secondReviewer, { rating: 8 });
      await addReview(thirdReviewer, { rating: 8 });

      await expect(getMovieRating()).resolves.toEqual({ averageRating: 7.7, reviewCount: 3 });

      const listResponse = await request(app).get('/api/movies');
      expect(listResponse.body.movies[0]).toMatchObject({ averageRating: 7.7, reviewCount: 3 });
    });

    it('updates the rating when a review is changed or deleted', async () => {
      const secondReviewer = await createUserSession(app, 'Second');
      const { body } = await addReview(reviewer, { rating: 4 });
      await addReview(secondReviewer, { rating: 8 });

      await request(app)
        .put(`/api/reviews/${body.review.id}`)
        .set('Authorization', reviewer.authorizationHeader)
        .send({ rating: 10 });
      await expect(getMovieRating()).resolves.toEqual({ averageRating: 9, reviewCount: 2 });

      await request(app)
        .delete(`/api/reviews/${body.review.id}`)
        .set('Authorization', reviewer.authorizationHeader);
      await expect(getMovieRating()).resolves.toEqual({ averageRating: 8, reviewCount: 1 });
    });

    it('removes the reviews of a deleted movie', async () => {
      const { body } = await addReview(reviewer);
      const admin = await createAdminSession(app);

      await request(app).delete(`/api/movies/${movieId}`).set('Authorization', admin.authorizationHeader);

      const response = await request(app).get(`/api/reviews/${body.review.id}`);
      expect(response.status).toBe(404);
    });
  });
});
