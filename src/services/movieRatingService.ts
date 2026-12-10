import { Types } from 'mongoose';
import { ReviewModel } from '../models/Review';
import { MovieRating, RatingTotals, summarizeRating } from '../utils/rating';

interface MovieRatingTotals extends RatingTotals {
  _id: Types.ObjectId;
}

export async function getMovieRatings(movieIds: Types.ObjectId[]): Promise<Map<string, MovieRating>> {
  const ratingTotals = await ReviewModel.aggregate<MovieRatingTotals>([
    { $match: { movie: { $in: movieIds } } },
    { $group: { _id: '$movie', averageRating: { $avg: '$rating' }, reviewCount: { $sum: 1 } } },
  ]);

  const ratingsByMovieId = new Map<string, MovieRating>();
  for (const totals of ratingTotals) {
    ratingsByMovieId.set(totals._id.toString(), summarizeRating(totals));
  }
  return ratingsByMovieId;
}
