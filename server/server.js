import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';

connectDB()
  .then(() => app.listen(env.port, () => console.log(`PersonalVault API on http://localhost:${env.port}`)))
  .catch((e) => {
    console.error('Failed to start', e);
    process.exit(1);
  });
