import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import {
  listAuditLogs,
  getAuditLogById,
  listAuditLogsForEntity,
  listAuditLogsForActor,
} from './auditLog.service.js';

export const list = asyncHandler(async (req, res) => {
  const result = await listAuditLogs(req.parsedQuery);
  new ApiResponse(200, result, 'Audit logs retrieved').send(res);
});

export const getById = asyncHandler(async (req, res) => {
  const log = await getAuditLogById(req.params.auditLogId);
  new ApiResponse(200, { auditLog: log }, 'Audit log retrieved').send(res);
});

export const listForEntity = asyncHandler(async (req, res) => {
  const result = await listAuditLogsForEntity(req.params.entityType, req.params.entityId, req.parsedQuery);
  new ApiResponse(200, result, 'Audit logs retrieved').send(res);
});

export const listForActor = asyncHandler(async (req, res) => {
  const result = await listAuditLogsForActor(req.params.userId, req.parsedQuery);
  new ApiResponse(200, result, 'Audit logs retrieved').send(res);
});
