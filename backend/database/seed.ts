import dotenv from 'dotenv';
dotenv.config();

import { initDatabase, pool } from '../src/config/db';
import { seedDatabase } from '../src/config/seed';

initDatabase()
  .then(() => seedDatabase())
  .then(() => pool.end())
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  });
