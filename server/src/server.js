import 'dotenv/config';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';

let server;

async function startServer() {
  try {
    if (!env.isTest && !env.jwtSecret) {
      throw new Error(
        'JWT_SECRET is required. Copy server/.env.example to server/.env and set a strong JWT_SECRET.'
      );
    }
    await connectDB();
    server = app.listen(env.port, () => {
      console.log(`TrackForge server listening on http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error('Failed to start TrackForge server:', error.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`Received ${signal}; shutting down TrackForge server...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
