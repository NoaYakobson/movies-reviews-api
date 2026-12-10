import { roundToOneDecimal, summarizeRating } from '../../src/utils/rating';

describe('roundToOneDecimal', () => {
  it.each([
    [7.666, 7.7],
    [7.64, 7.6],
    [8, 8],
    [7.25, 7.3],
  ])('rounds %d to %d', (value, expected) => {
    expect(roundToOneDecimal(value)).toBe(expected);
  });
});

describe('summarizeRating', () => {
  it('returns no average and a zero count for a movie without reviews', () => {
    expect(summarizeRating()).toEqual({ averageRating: null, reviewCount: 0 });
  });

  it('rounds the average and keeps the count', () => {
    expect(summarizeRating({ averageRating: 23 / 3, reviewCount: 3 })).toEqual({
      averageRating: 7.7,
      reviewCount: 3,
    });
  });
});
