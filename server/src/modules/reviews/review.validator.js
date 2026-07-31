import { ApiError } from '../../core/ApiError.js';
import { REVIEW_STATUS_VALUES } from '../../shared/constants/reviewStatuses.js';

const MAX_LIMIT = 100;
const DEFAULT_LIMIT = 25;

const PROTECTED_FIELDS = [
  'reviewId',
  'reviewer',
  'provider',
  'providerProfile',
  'serviceListing',
  'serviceBooking',
  'status',
  'providerResponse',
  'moderatedAt',
  'moderatedBy',
  'createdAt',
  'updatedAt',
  'isActive',
  '_id',
  '__v',
];

export const validateReviewCreateInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  const attempted = PROTECTED_FIELDS.filter((field) => field in body);
  if (attempted.length > 0) {
    return next(
      ApiError.forbidden(`The following fields cannot be set directly: ${attempted.join(', ')}`)
    );
  }

  if (body.rating === undefined || !Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5) {
    errors.push('rating must be an integer between 1 and 5');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Review validation failed', errors));
  }

  req.sanitizedBody = {
    rating: body.rating,
    title: body.title,
    comment: body.comment,
  };

  next();
};

export const validateReviewUpdateInput = (req, res, next) => {
  const body = req.body || {};

  if (Object.keys(body).length === 0) {
    return next(ApiError.badRequest('Request body cannot be empty'));
  }

  const attempted = PROTECTED_FIELDS.filter((field) => field in body);
  if (attempted.length > 0) {
    return next(
      ApiError.forbidden(`The following fields cannot be modified: ${attempted.join(', ')}`)
    );
  }

  const errors = [];

  if (body.rating !== undefined && (!Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5)) {
    errors.push('rating must be an integer between 1 and 5');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Review validation failed', errors));
  }

  req.sanitizedBody = {
    rating: body.rating,
    title: body.title,
    comment: body.comment,
  };

  next();
};

export const validateProviderResponseInput = (req, res, next) => {
  const { message } = req.body || {};

  if (!message || !message.trim()) {
    return next(ApiError.badRequest('A response message is required'));
  }

  next();
};

export const validateModerationInput = (req, res, next) => {
  const { moderationReason } = req.body || {};

  if (!moderationReason || !moderationReason.trim()) {
    return next(ApiError.badRequest('A moderationReason is required'));
  }

  next();
};

export const validateReviewIdParam = (req, res, next) => {
  const { reviewId } = req.params;

  if (!reviewId || typeof reviewId !== 'string') {
    return next(ApiError.badRequest('A valid reviewId is required'));
  }

  next();
};

export const validateAdminReviewListQuery = (req, res, next) => {
  const { page, limit, status, rating, providerId, search } = req.query;
  const errors = [];

  const parsedPage = page !== undefined ? Number(page) : 1;
  const parsedLimit = limit !== undefined ? Number(limit) : DEFAULT_LIMIT;

  if (!Number.isInteger(parsedPage) || parsedPage < 1) {
    errors.push('page must be a positive integer');
  }

  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > MAX_LIMIT) {
    errors.push(`limit must be an integer between 1 and ${MAX_LIMIT}`);
  }

  if (status !== undefined && !REVIEW_STATUS_VALUES.includes(status)) {
    errors.push(`status must be one of: ${REVIEW_STATUS_VALUES.join(', ')}`);
  }

  const parsedRating = rating !== undefined ? Number(rating) : undefined;
  if (parsedRating !== undefined && (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5)) {
    errors.push('rating must be an integer between 1 and 5');
  }

  if (search !== undefined && String(search).length > 200) {
    errors.push('search must be 200 characters or fewer');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Review query validation failed', errors));
  }

  req.parsedQuery = {
    page: parsedPage,
    limit: parsedLimit,
    status,
    rating: parsedRating,
    providerId,
    search: search ? String(search).trim() : undefined,
  };

  next();
};
