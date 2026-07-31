import { joinAuthorizedRooms } from './socketRooms.js';
import { logger } from '../config/logger.js';

// Sockets never trigger business-logic mutations; all writes continue to
// flow through the authenticated REST API. The only server-side handling
// needed here is room membership on connect and basic connection hygiene.
export const registerSocketConnection = async (socket) => {
  await joinAuthorizedRooms(socket);

  socket.on('disconnect', (reason) => {
    logger.debug('Socket disconnected', { userId: socket.data.user?.id, reason });
  });

  socket.on('error', (error) => {
    logger.error('Socket error', { userId: socket.data.user?.id, error: error.message });
  });
};
