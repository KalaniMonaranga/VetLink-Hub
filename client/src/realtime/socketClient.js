import { io } from 'socket.io-client';
import { REALTIME_ENABLED, SOCKET_URL } from '../config/env';

let socket = null;

// A single module-level socket instance shared by the whole app. connect()
// is idempotent — calling it while already connected (or connecting) with
// the same token reuses the existing socket instead of opening a second
// connection.
export const connectSocket = (token) => {
  if (!token || !REALTIME_ENABLED) {
    return null;
  }

  if (socket && socket.auth?.token === token && (socket.connected || socket.active)) {
    return socket;
  }

  if (socket) {
    socket.disconnect();
  }

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10000,
    randomizationFactor: 0.5,
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
};

export const getSocket = () => socket;
