import { verifyAccessToken } from '../modules/auth/token.service.js';
import { User } from '../modules/users/user.model.js';
import { ACCOUNT_STATUS } from '../shared/constants/statuses.js';
import { logger } from '../config/logger.js';

const BLOCKED_ACCOUNT_STATUSES = new Set([ACCOUNT_STATUS.SUSPENDED, ACCOUNT_STATUS.REJECTED]);

export const socketAuthentication = async (socket, next) => {
  const token = socket.handshake.auth?.token;

  if (!token || typeof token !== 'string') {
    return next(new Error('Authentication token is required'));
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    return next(new Error('Invalid or expired token'));
  }

  try {
    const user = await User.findById(payload.sub).select('accountStatus role');

    if (!user) {
      return next(new Error('Invalid or expired token'));
    }

    if (BLOCKED_ACCOUNT_STATUSES.has(user.accountStatus)) {
      return next(new Error('Account is not active'));
    }

    socket.data.user = { id: payload.sub, role: user.role };
    return next();
  } catch (error) {
    logger.error('Socket authentication failed', { error: error.message });
    return next(new Error('Invalid or expired token'));
  }
};
