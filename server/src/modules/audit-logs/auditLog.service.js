import { AuditLog } from './auditLog.model.js';
import { ApiError } from '../../core/ApiError.js';

const buildPaginationResponse = (items, totalItems, page, limit) => ({
  items,
  pagination: {
    page,
    limit,
    totalItems,
    totalPages: Math.ceil(totalItems / limit) || 0,
  },
});

const buildFilter = (query) => {
  const filter = {};

  if (query.action) filter.action = query.action;
  if (query.entityType) filter.entityType = query.entityType;
  if (query.entityId) filter.entityId = String(query.entityId);
  if (query.result) filter.result = query.result;
  if (query.actorId) filter.actor = query.actorId;
  if (query.actorRole) filter['actorSnapshot.role'] = String(query.actorRole);

  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate) filter.createdAt.$gte = new Date(query.startDate);
    if (query.endDate) filter.createdAt.$lte = new Date(query.endDate);
  }

  if (query.search) {
    const safeSearch = String(query.search).slice(0, 200);
    filter.description = { $regex: safeSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  }

  return filter;
};

export const listAuditLogs = async (query) => {
  const filter = buildFilter(query);
  const sort = { createdAt: query.sortOrder === 'oldest' ? 1 : -1 };
  const skip = (query.page - 1) * query.limit;

  const [items, totalItems] = await Promise.all([
    AuditLog.find(filter).sort(sort).skip(skip).limit(query.limit),
    AuditLog.countDocuments(filter),
  ]);

  return buildPaginationResponse(items, totalItems, query.page, query.limit);
};

export const getAuditLogById = async (auditLogId) => {
  const log = await AuditLog.findOne({ auditLogId });

  if (!log) {
    throw ApiError.notFound('Audit log not found');
  }

  return log;
};

export const listAuditLogsForEntity = async (entityType, entityId, query) => {
  const filter = { entityType, entityId: String(entityId) };
  const sort = { createdAt: query.sortOrder === 'oldest' ? 1 : -1 };
  const skip = (query.page - 1) * query.limit;

  const [items, totalItems] = await Promise.all([
    AuditLog.find(filter).sort(sort).skip(skip).limit(query.limit),
    AuditLog.countDocuments(filter),
  ]);

  return buildPaginationResponse(items, totalItems, query.page, query.limit);
};

export const listAuditLogsForActor = async (userId, query) => {
  const filter = { actor: userId };
  const sort = { createdAt: query.sortOrder === 'oldest' ? 1 : -1 };
  const skip = (query.page - 1) * query.limit;

  const [items, totalItems] = await Promise.all([
    AuditLog.find(filter).sort(sort).skip(skip).limit(query.limit),
    AuditLog.countDocuments(filter),
  ]);

  return buildPaginationResponse(items, totalItems, query.page, query.limit);
};
