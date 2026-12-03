import { HydratedDocument, Schema, Types, model } from 'mongoose';

export interface Movie {
  title: string;
  releaseYear: number;
  genres: string[];
  director: string;
  actors: string[];
  description: string;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type MovieDocument = HydratedDocument<Movie>;

const movieSchema = new Schema<Movie>(
  {
    title: { type: String, required: true, trim: true },
    releaseYear: { type: Number, required: true },
    genres: { type: [String], required: true },
    director: { type: String, required: true, trim: true },
    actors: { type: [String], default: [] },
    description: { type: String, default: '' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_document, { _id, ...publicMovie }) => publicMovie,
    },
  },
);

movieSchema.index({ title: 1 });

export const MovieModel = model<Movie>('Movie', movieSchema);
