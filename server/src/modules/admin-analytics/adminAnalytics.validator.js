import { ApiError } from '../../core/ApiError.js';

const INTERVAL_VALUES = ['day', 'week', 'month'];
const MAX_RECENT_ACTIVITY_LIMIT = 100;
const DEFAULT_RECENT_ACTIVITY_LIMIT = 20;

export const validateDateRangeQuery = (req, res, next) => {
  const { startDate, endDate, interval } = req.query;
  const errors = [];

  if (startDate !== undefined && Number.isNaN(new Date(startDate).getTime())) {
    errors.push('startDate must be a valid date');
  }

  if (endDate !== undefined && Number.isNaN(new Date(endDate).getTime())) {
    errors.push('endDate must be a valid date');
  }

  if (interval !== undefined && !INTERVAL_VALUES.includes(interval)) {
    errors.push(`interval must be one of: ${INTERVAL_VALUES.join(', ')}`);
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Analytics query validation failed', errors));
  }

  req.parsedAnalyticsQuery = {
    startDate,
    endDate,
    interval: interval || 'day',
  };

  next();
};

export const validateRecentActivityQuery = (req, res, next) => {
  const { limit } = req.query;
  const parsedLimit = limit !== undefined ? Number(limit) : DEFAULT_RECENT_ACTIVITY_LIMIT;

  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > MAX_RECENT_ACTIVITY_LIMIT) {
    return next(ApiError.badRequest(`limit must be an integer between 1 and ${MAX_RECENT_ACTIVITY_LIMIT}`));
  }

  req.parsedLimit = parsedLimit;
  next();
};
