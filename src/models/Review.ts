import { HydratedDocument, Schema, Types, model } from 'mongoose';

export const MIN_RATING = 1;
export const MAX_RATING = 10;

export interface Review {
  movie: Types.ObjectId;
  user: Types.ObjectId;
  rating: number;
  text: string;
  createdAt: Date;
  updatedAt: Date;
}

export type ReviewDocument = HydratedDocument<Review>;

const reviewSchema = new Schema<Review>(
  {
    movie: { type: Schema.Types.ObjectId, ref: 'Movie', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: MIN_RATING, max: MAX_RATING },
    text: { type: String, default: '' },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_document, { _id, ...publicReview }) => publicReview,
    },
  },
);

reviewSchema.index({ movie: 1, user: 1 }, { unique: true });

export const ReviewModel = model<Review>('Review', reviewSchema);
