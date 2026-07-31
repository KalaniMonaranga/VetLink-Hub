import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { writeAuditLog } from '../../shared/helpers/writeAuditLog.js';
import {
  registerUser,
  loginUser,
  refreshUserSession,
  logoutUser,
  getCurrentUser,
} from './auth.service.js';

const sanitizeUser = (user) => {
  const plain = user.toObject();
  delete plain.password;
  delete plain.refreshTokenHash;
  return plain;
};

const buildRequestContext = (req) => ({
  requestId: req.requestId,
  method: req.method,
  route: req.originalUrl,
  ipAddress: req.ip,
  userAgent: req.headers['user-agent'],
});

export const register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await registerUser(req.body);

  new ApiResponse(
    201,
    { user: sanitizeUser(user), accessToken, refreshToken },
    'Registration successful'
  ).send(res);
});

export const login = asyncHandler(async (req, res) => {
  const requestContext = buildRequestContext(req);

  try {
    const { user, accessToken, refreshToken } = await loginUser(req.body);

    await writeAuditLog({
      actor: user._id,
      action: 'login_success',
      entityType: 'user',
      entityId: user.userId,
      entityMongoId: user._id,
      description: 'User logged in successfully',
      requestContext,
      result: 'success',
    });

    new ApiResponse(
      200,
      { user: sanitizeUser(user), accessToken, refreshToken },
      'Login successful'
    ).send(res);
  } catch (error) {
    await writeAuditLog({
      action: 'login_failure',
      entityType: 'user',
      description: 'Login attempt failed',
      requestContext,
      result: 'failure',
      statusCode: error.statusCode,
      failureReason: error.message,
      metadata: { email: req.body?.email },
    });

    throw error;
  }
});

export const refresh = asyncHandler(async (req, res) => {
  const { refreshToken: incomingToken } = req.body;
  const { user, accessToken, refreshToken } = await refreshUserSession(incomingToken);

  new ApiResponse(
    200,
    { user: sanitizeUser(user), accessToken, refreshToken },
    'Token refreshed successfully'
  ).send(res);
});

export const logout = asyncHandler(async (req, res) => {
  await logoutUser(req.user.id);

  await writeAuditLog({
    actor: req.user.id,
    action: 'logout',
    entityType: 'user',
    entityMongoId: req.user.id,
    description: 'User logged out',
    requestContext: buildRequestContext(req),
    result: 'success',
  });

  new ApiResponse(200, null, 'Logout successful').send(res);
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await getCurrentUser(req.user.id);

  new ApiResponse(200, { user: sanitizeUser(user) }, 'Current user retrieved').send(res);
});
