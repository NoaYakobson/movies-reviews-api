export interface MovieRating {
  averageRating: number | null;
  reviewCount: number;
}

export interface RatingTotals {
  averageRating: number;
  reviewCount: number;
}

export function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function summarizeRating(ratingTotals?: RatingTotals): MovieRating {
  if (!ratingTotals) {
    return { averageRating: null, reviewCount: 0 };
  }
  return {
    averageRating: roundToOneDecimal(ratingTotals.averageRating),
    reviewCount: ratingTotals.reviewCount,
  };
}
