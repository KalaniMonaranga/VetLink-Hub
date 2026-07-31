import { ApiError } from '../../core/ApiError.js';
import { AUDIT_ACTION_VALUES, AUDIT_RESULT_VALUES } from '../../shared/constants/auditActions.js';
import { AUDIT_ENTITY_TYPE_VALUES } from '../../shared/constants/auditEntityTypes.js';

const MAX_LIMIT = 100;
const DEFAULT_LIMIT = 25;
const AUDIT_LOG_ID_REGEX = /^AUD-\d{6}$/;

const isValidObjectIdLike = (value) => /^[a-fA-F0-9]{24}$/.test(value);

export const validateAuditLogQuery = (req, res, next) => {
  const { page, limit, action, entityType, result, sortOrder, startDate, endDate, actorId } = req.query;
  const errors = [];

  const parsedPage = page !== undefined ? Number(page) : 1;
  const parsedLimit = limit !== undefined ? Number(limit) : DEFAULT_LIMIT;

  if (!Number.isInteger(parsedPage) || parsedPage < 1) {
    errors.push('page must be a positive integer');
  }

  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > MAX_LIMIT) {
    errors.push(`limit must be an integer between 1 and ${MAX_LIMIT}`);
  }

  if (action !== undefined && !AUDIT_ACTION_VALUES.includes(action)) {
    errors.push(`action must be one of: ${AUDIT_ACTION_VALUES.join(', ')}`);
  }

  if (entityType !== undefined && !AUDIT_ENTITY_TYPE_VALUES.includes(entityType)) {
    errors.push(`entityType must be one of: ${AUDIT_ENTITY_TYPE_VALUES.join(', ')}`);
  }

  if (result !== undefined && !AUDIT_RESULT_VALUES.includes(result)) {
    errors.push(`result must be one of: ${AUDIT_RESULT_VALUES.join(', ')}`);
  }

  if (sortOrder !== undefined && !['newest', 'oldest'].includes(sortOrder)) {
    errors.push('sortOrder must be one of: newest, oldest');
  }

  if (startDate !== undefined && Number.isNaN(new Date(startDate).getTime())) {
    errors.push('startDate must be a valid date');
  }

  if (endDate !== undefined && Number.isNaN(new Date(endDate).getTime())) {
    errors.push('endDate must be a valid date');
  }

  if (actorId !== undefined && !isValidObjectIdLike(actorId)) {
    errors.push('actorId must be a valid user ObjectId');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Audit log query validation failed', errors));
  }

  req.parsedQuery = {
    page: parsedPage,
    limit: parsedLimit,
    action,
    entityType,
    result,
    sortOrder: sortOrder || 'newest',
    startDate,
    endDate,
    actorId,
    actorRole: req.query.actorRole,
    entityId: req.query.entityId,
    search: req.query.search,
  };

  next();
};

export const validateAuditLogIdParam = (req, res, next) => {
  const { auditLogId } = req.params;

  if (!auditLogId || !AUDIT_LOG_ID_REGEX.test(auditLogId)) {
    return next(ApiError.badRequest('A valid auditLogId is required (format: AUD-000000)'));
  }

  next();
};

export const validateEntityTypeParam = (req, res, next) => {
  const { entityType } = req.params;

  if (!AUDIT_ENTITY_TYPE_VALUES.includes(entityType)) {
    return next(ApiError.badRequest(`entityType must be one of: ${AUDIT_ENTITY_TYPE_VALUES.join(', ')}`));
  }

  next();
};

export const validateUserIdParam = (req, res, next) => {
  const { userId } = req.params;

  if (!userId || !isValidObjectIdLike(userId)) {
    return next(ApiError.badRequest('A valid userId is required'));
  }

  next();
};
