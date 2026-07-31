import { ApiError } from '../../core/ApiError.js';

const MAX_RANGE_DAYS = 366;
const DEFAULT_RANGE_DAYS = 30;

export const resolveDateRange = (startDate, endDate) => {
  const now = new Date();

  let start = startDate ? new Date(startDate) : new Date(now.getTime() - DEFAULT_RANGE_DAYS * 24 * 60 * 60 * 1000);
  let end = endDate ? new Date(endDate) : now;

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw ApiError.badRequest('startDate and endDate must be valid dates');
  }

  if (end < start) {
    throw ApiError.badRequest('endDate must be on or after startDate');
  }

  const rangeDays = (end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000);
  if (rangeDays > MAX_RANGE_DAYS) {
    throw ApiError.badRequest(`The maximum date range is ${MAX_RANGE_DAYS} days`);
  }

  return { start, end };
};

const DAY_MS = 24 * 60 * 60 * 1000;

const startOfUtcDay = (date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
const startOfUtcWeek = (date) => {
  const day = startOfUtcDay(date);
  const weekday = day.getUTCDay();
  day.setUTCDate(day.getUTCDate() - weekday);
  return day;
};
const startOfUtcMonth = (date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));

export const bucketKeyForInterval = (date, interval) => {
  if (interval === 'week') {
    return startOfUtcWeek(date).toISOString().slice(0, 10);
  }
  if (interval === 'month') {
    return startOfUtcMonth(date).toISOString().slice(0, 7);
  }
  return startOfUtcDay(date).toISOString().slice(0, 10);
};

export const generateBucketSequence = (start, end, interval) => {
  const buckets = [];
  let cursor =
    interval === 'week' ? startOfUtcWeek(start) : interval === 'month' ? startOfUtcMonth(start) : startOfUtcDay(start);

  while (cursor <= end) {
    buckets.push(bucketKeyForInterval(cursor, interval));

    if (interval === 'week') {
      cursor = new Date(cursor.getTime() + 7 * DAY_MS);
    } else if (interval === 'month') {
      cursor = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1));
    } else {
      cursor = new Date(cursor.getTime() + DAY_MS);
    }
  }

  return buckets;
};
