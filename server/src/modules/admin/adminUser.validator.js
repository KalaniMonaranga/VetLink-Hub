import { ApiError } from '../../core/ApiError.js';
import { ROLE_VALUES } from '../../shared/constants/roles.js';
import { ACCOUNT_STATUS_VALUES } from '../../shared/constants/statuses.js';

const MAX_LIMIT = 100;
const DEFAULT_LIMIT = 25;
const USER_ID_REGEX = /^USR-\d{6}$/;
const SORT_FIELD_VALUES = ['createdAt', 'lastLoginAt', 'firstName', 'lastName'];

export const validateUserListQuery = (req, res, next) => {
  const { page, limit, role, accountStatus, search, sortField, sortOrder } = req.query;
  const errors = [];

  const parsedPage = page !== undefined ? Number(page) : 1;
  const parsedLimit = limit !== undefined ? Number(limit) : DEFAULT_LIMIT;

  if (!Number.isInteger(parsedPage) || parsedPage < 1) {
    errors.push('page must be a positive integer');
  }

  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > MAX_LIMIT) {
    errors.push(`limit must be an integer between 1 and ${MAX_LIMIT}`);
  }

  if (role !== undefined && !ROLE_VALUES.includes(role)) {
    errors.push(`role must be one of: ${ROLE_VALUES.join(', ')}`);
  }

  if (accountStatus !== undefined && !ACCOUNT_STATUS_VALUES.includes(accountStatus)) {
    errors.push(`accountStatus must be one of: ${ACCOUNT_STATUS_VALUES.join(', ')}`);
  }

  if (sortField !== undefined && !SORT_FIELD_VALUES.includes(sortField)) {
    errors.push(`sortField must be one of: ${SORT_FIELD_VALUES.join(', ')}`);
  }

  if (sortOrder !== undefined && !['asc', 'desc'].includes(sortOrder)) {
    errors.push('sortOrder must be one of: asc, desc');
  }

  if (search !== undefined && String(search).length > 200) {
    errors.push('search must be 200 characters or fewer');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('User query validation failed', errors));
  }

  req.parsedQuery = {
    page: parsedPage,
    limit: parsedLimit,
    role,
    accountStatus,
    search: search ? String(search).trim() : undefined,
    sortField: sortField || 'createdAt',
    sortOrder: sortOrder || 'desc',
  };

  next();
};

export const validateUserIdParam = (req, res, next) => {
  const { userId } = req.params;

  if (!userId || !USER_ID_REGEX.test(userId)) {
    return next(ApiError.badRequest('A valid userId is required (format: USR-000000)'));
  }

  next();
};

export const validateSuspendInput = (req, res, next) => {
  const { reason } = req.body || {};

  if (!reason || !String(reason).trim()) {
    return next(ApiError.badRequest('A suspension reason is required'));
  }

  req.sanitizedBody = { reason: String(reason).trim() };
  next();
};
