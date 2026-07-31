import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { writeAuditLog } from '../../shared/helpers/writeAuditLog.js';
import { listUsers, getUserById, suspendUser, reactivateUser } from './adminUser.service.js';

const buildRequestContext = (req) => ({
  requestId: req.requestId,
  method: req.method,
  route: req.originalUrl,
  ipAddress: req.ip,
  userAgent: req.headers['user-agent'],
});

export const list = asyncHandler(async (req, res) => {
  const result = await listUsers(req.parsedQuery);
  new ApiResponse(200, result, 'Users retrieved').send(res);
});

export const getById = asyncHandler(async (req, res) => {
  const result = await getUserById(req.params.userId);
  new ApiResponse(200, result, 'User retrieved').send(res);
});

export const suspend = asyncHandler(async (req, res) => {
  const { reason } = req.sanitizedBody;
  const { user } = await suspendUser(req.params.userId, req.user.id, reason);

  await writeAuditLog({
    actor: req.user.id,
    action: 'suspend',
    entityType: 'user',
    entityId: user.userId,
    entityMongoId: user._id,
    description: `Suspended user ${user.userId}`,
    metadata: { reason },
    requestContext: buildRequestContext(req),
    result: 'success',
  });

  new ApiResponse(200, { user }, 'User suspended').send(res);
});

export const reactivate = asyncHandler(async (req, res) => {
  const user = await reactivateUser(req.params.userId);

  await writeAuditLog({
    actor: req.user.id,
    action: 'reactivate',
    entityType: 'user',
    entityId: user.userId,
    entityMongoId: user._id,
    description: `Reactivated user ${user.userId}`,
    requestContext: buildRequestContext(req),
    result: 'success',
  });

  new ApiResponse(200, { user }, 'User reactivated').send(res);
});
