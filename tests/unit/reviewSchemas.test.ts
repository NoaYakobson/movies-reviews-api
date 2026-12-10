import { createReviewSchema, updateReviewSchema } from '../../src/validation/reviewSchemas';

describe('createReviewSchema', () => {
  it('accepts a rating with text', () => {
    expect(createReviewSchema.parse({ rating: 8, text: 'Great movie' })).toEqual({
      rating: 8,
      text: 'Great movie',
    });
  });

  it('allows a review without text', () => {
    expect(createReviewSchema.parse({ rating: 1 })).toEqual({ rating: 1, text: '' });
  });

  it.each([0, 11, 7.5, '8'])('rejects the rating %p', (rating) => {
    expect(createReviewSchema.safeParse({ rating }).success).toBe(false);
  });

  it('requires a rating', () => {
    expect(createReviewSchema.safeParse({ text: 'No rating' }).success).toBe(false);
  });
});

describe('updateReviewSchema', () => {
  it('accepts changing only the text', () => {
    expect(updateReviewSchema.parse({ text: 'Changed my mind' })).toEqual({ text: 'Changed my mind' });
  });

  it('rejects an empty update', () => {
    expect(updateReviewSchema.safeParse({}).success).toBe(false);
  });
});
