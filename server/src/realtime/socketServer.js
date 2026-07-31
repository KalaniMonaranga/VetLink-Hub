import { Server } from 'socket.io';
import { corsOptions } from '../config/cors.js';
import { logger } from '../config/logger.js';
import { socketAuthentication } from './socketAuthentication.js';
import { registerSocketConnection } from './socketEvents.js';
import { setSocketIoInstance } from './realtimePublisher.js';

// Simple in-memory guard against connection floods from a single client.
// Not a substitute for infrastructure-level rate limiting, but enough to
// stop a misbehaving/compromised client from opening unbounded sockets.
const CONNECTIONS_PER_WINDOW = 20;
const WINDOW_MS = 60_000;
const connectionAttempts = new Map();

const isRateLimited = (key) => {
  const now = Date.now();
  const attempts = (connectionAttempts.get(key) || []).filter((ts) => now - ts < WINDOW_MS);
  attempts.push(now);
  connectionAttempts.set(key, attempts);
  return attempts.length > CONNECTIONS_PER_WINDOW;
};

export const initSocketServer = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: corsOptions.origin,
      credentials: true,
    },
    maxHttpBufferSize: 32 * 1024,
  });

  io.use((socket, next) => {
    const key = socket.handshake.address || 'unknown';
    if (isRateLimited(key)) {
      return next(new Error('Too many connection attempts'));
    }
    return next();
  });

  io.use(socketAuthentication);

  io.on('connection', (socket) => {
    registerSocketConnection(socket).catch((error) => {
      logger.error('Failed to register socket connection', { error: error.message });
      socket.disconnect(true);
    });
  });

  io.engine.on('connection_error', (error) => {
    logger.debug('Socket.IO engine connection error', { message: error.message });
  });

  setSocketIoInstance(io);
  logger.info('Socket.IO server initialized');

  return io;
};

// Disconnects every socket belonging to a user. Used when an account is
// suspended/rejected mid-session so the client loses live access promptly
// instead of waiting for its access token to expire.
export const disconnectUserSockets = (io, userId) => {
  if (!io) {
    return;
  }

  const room = `user:${userId}`;
  io.in(room).disconnectSockets(true);
};
