import 'dotenv/config';
import mongoose from 'mongoose';
import app from './src/app.js';
import { connectDatabase } from './src/config/database.js';
import { validateEnvironment } from './src/config/validateEnvironment.js';
import { logger } from './src/config/logger.js';
import { initSocketServer } from './src/realtime/socketServer.js';
import { getSocketIoInstance } from './src/realtime/realtimePublisher.js';

const PORT = process.env.PORT || 5000;
const SHUTDOWN_TIMEOUT_MS = 10000;

let httpServer;
let isShuttingDown = false;

const start = async () => {
  try {
    validateEnvironment();
    await connectDatabase();

    httpServer = app.listen(PORT, () => {
      logger.info(`VetLink-Hub server running on port ${PORT}`);
    });

    initSocketServer(httpServer);
  } catch (error) {
    logger.error('Failed to start server', { error: error.message });
    process.exit(1);
  }
};

export const shutdown = async (signal, exitCode = 0) => {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  logger.info(`Received ${signal}. Starting graceful shutdown.`);

  const forceExitTimer = setTimeout(() => {
    logger.error('Graceful shutdown timed out. Forcing exit.');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExitTimer.unref();

  try {
    const io = getSocketIoInstance();
    if (io) {
      // io.close() also closes the underlying httpServer it was attached
      // to, so it replaces the separate httpServer.close() call below.
      await new Promise((resolve) => {
        io.close(() => resolve());
      });
      logger.info('Socket.IO and HTTP server closed.');
    } else if (httpServer) {
      await new Promise((resolve, reject) => {
        httpServer.close((error) => (error ? reject(error) : resolve()));
      });
      logger.info('HTTP server closed.');
    }

    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      logger.info('MongoDB connection closed.');
    }

    clearTimeout(forceExitTimer);
    process.exit(exitCode);
  } catch (error) {
    logger.error('Error during graceful shutdown', { error: error.message });
    clearTimeout(forceExitTimer);
    process.exit(1);
  }
};

process.on('SIGTERM', () => shutdown('SIGTERM', 0));
process.on('SIGINT', () => shutdown('SIGINT', 0));

process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', { error: error.message, stack: error.stack });
  shutdown('uncaughtException', 1);
});

process.on('unhandledRejection', (reason) => {
  const message = reason instanceof Error ? reason.message : String(reason);
  logger.error('Unhandled promise rejection', { error: message });
  shutdown('unhandledRejection', 1);
});

if (process.env.NODE_ENV !== 'test') {
  start();
}

export { app, start };
