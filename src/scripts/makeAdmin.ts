import { connectToDatabase, disconnectFromDatabase } from '../config/database';
import { env } from '../config/env';
import { promoteUserToAdminByEmail } from '../services/userService';

async function makeAdmin(email: string | undefined) {
  if (!email) {
    throw new Error('Usage: npm run make-admin -- <email>');
  }

  await connectToDatabase(env.mongoUri);
  try {
    const user = await promoteUserToAdminByEmail(email);
    console.log(`${user.email} is now an admin`);
  } finally {
    await disconnectFromDatabase();
  }
}

makeAdmin(process.argv[2]).catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
