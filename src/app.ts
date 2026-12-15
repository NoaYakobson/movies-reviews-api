import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { openApiDocument } from './docs/openApiDocument';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFoundHandler';
import { authRouter } from './routes/authRoutes';
import { movieRouter } from './routes/movieRoutes';
import { movieReviewRouter, reviewRouter } from './routes/reviewRoutes';
import { userRouter } from './routes/userRoutes';

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/health', (_request, response) => {
    response.json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/movies/:movieId/reviews', movieReviewRouter);
  app.use('/api/movies', movieRouter);
  app.use('/api/reviews', reviewRouter);
  app.use('/api/users', userRouter);

  app.get('/api-docs.json', (_request, response) => {
    response.json(openApiDocument);
  });
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
