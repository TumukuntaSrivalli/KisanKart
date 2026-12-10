import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import app from './app';
import { initSocket } from './config/socket';
import { initDatabase } from './config/db';
import { seedDatabase } from '../database/seed';

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);
initSocket(server);

async function start() {
  try {
    await initDatabase();
    await seedDatabase();
  } catch (err) {
    console.error('Database initialization warning:', err);
  }

  server.listen(PORT, () => {
    console.log(`KisanKart (AgriConnect) server running on port ${PORT}`);
  });
}

start();
