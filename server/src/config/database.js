import mongoose from 'mongoose';
import { env } from './environment.js';

let listenersAttached = false;

export const connectDatabase = async () => {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  // Serverless hosts may retry a failed connect in the same process; attach
  // the logging listeners once so they don't pile up on every retry.
  if (!listenersAttached) {
    listenersAttached = true;
    attachConnectionListeners();
  }

  await mongoose.connect(env.mongodbUri);
};

const attachConnectionListeners = () => {
  mongoose.connection.on('connected', () => {
    console.log('MongoDB connected:', mongoose.connection.name);
  });

  mongoose.connection.on('error', (error) => {
    console.error('MongoDB connection error:', error.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected');
  });
};
