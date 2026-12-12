import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export function getDbStatus() {
  return READY_STATE_LABELS[mongoose.connection.readyState] || 'unknown';
}

export async function connectDB(uriOverride) {
  const uri = uriOverride ?? env.mongoUri;

  if (!uri) {
    if (!env.isTest) {
      throw new Error(
        'MONGODB_URI is required. Copy server/.env.example to server/.env and set a valid MongoDB connection string.'
      );
    }
    return null;
  }

  const connection = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });
  if (!env.isTest) {
    console.log(`MongoDB connected: ${connection.connection.host}`);
  }
  return connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
