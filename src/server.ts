import { createApp } from './app';
import { connectToDatabase } from './config/database';
import { env } from './config/env';

async function startServer() {
  await connectToDatabase(env.mongoUri);
  const app = createApp();

  app.listen(env.port, () => {
    console.log(`Server running on http://localhost:${env.port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server', error);
  process.exit(1);
});
