import mongoose from 'mongoose';
import { env } from './environment.js';

export const connectDatabase = async () => {
  mongoose.connection.on('connected', () => {
    console.log('MongoDB connected:', mongoose.connection.name);
  });

  mongoose.connection.on('error', (error) => {
    console.error('MongoDB connection error:', error.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected');
  });

  await mongoose.connect(env.mongodbUri);
};
