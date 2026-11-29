import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { HttpError } from '../errors/HttpError';

const MONGO_DUPLICATE_KEY_CODE = 11000;

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: number }).code === MONGO_DUPLICATE_KEY_CODE
  );
}

export function errorHandler(
  error: unknown,
  _request: Request,
  response: Response,
  _next: NextFunction,
) {
  if (error instanceof HttpError) {
    return response.status(error.statusCode).json({ error: error.message, details: error.details });
  }

  if (error instanceof mongoose.Error.ValidationError) {
    return response.status(400).json({ error: 'Validation failed', details: error.message });
  }

  if (error instanceof mongoose.Error.CastError) {
    return response.status(400).json({ error: 'Invalid id' });
  }

  if (isDuplicateKeyError(error)) {
    return response.status(409).json({ error: 'Duplicate value' });
  }

  if (error instanceof SyntaxError) {
    return response.status(400).json({ error: 'Malformed JSON body' });
  }

  console.error(error);
  return response.status(500).json({ error: 'Internal server error' });
}
