import { ApiError } from '../../core/ApiError.js';
import { DAY_OF_WEEK_VALUES } from '../../shared/constants/clinicStatuses.js';

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const parseMinutes = (time) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

export const validateWeeklyHoursInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  if (!Array.isArray(body.weeklyHours) || body.weeklyHours.length === 0) {
    return next(ApiError.badRequest('weeklyHours must be a non-empty array'));
  }

  const seenDays = new Set();

  for (const entry of body.weeklyHours) {
    if (!entry || typeof entry !== 'object') {
      errors.push('Each weeklyHours entry must be an object');
      continue;
    }

    if (!DAY_OF_WEEK_VALUES.includes(entry.dayOfWeek)) {
      errors.push(`dayOfWeek must be one of: ${DAY_OF_WEEK_VALUES.join(', ')}`);
      continue;
    }

    if (seenDays.has(entry.dayOfWeek)) {
      errors.push(`Duplicate weeklyHours entry for ${entry.dayOfWeek}`);
      continue;
    }
    seenDays.add(entry.dayOfWeek);

    if (entry.isEnabled) {
      if (!entry.startTime || !TIME_REGEX.test(entry.startTime)) {
        errors.push(`${entry.dayOfWeek}: a valid startTime (HH:mm) is required when enabled`);
        continue;
      }
      if (!entry.endTime || !TIME_REGEX.test(entry.endTime)) {
        errors.push(`${entry.dayOfWeek}: a valid endTime (HH:mm) is required when enabled`);
        continue;
      }
      if (parseMinutes(entry.endTime) <= parseMinutes(entry.startTime)) {
        errors.push(`${entry.dayOfWeek}: endTime must be after startTime`);
      }
    }
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Weekly hours validation failed', errors));
  }

  req.sanitizedBody = {
    weeklyHours: DAY_OF_WEEK_VALUES.map((dayOfWeek) => {
      const entry = body.weeklyHours.find((e) => e.dayOfWeek === dayOfWeek);
      return entry
        ? {
            dayOfWeek,
            isEnabled: Boolean(entry.isEnabled),
            startTime: entry.isEnabled ? entry.startTime : undefined,
            endTime: entry.isEnabled ? entry.endTime : undefined,
          }
        : { dayOfWeek, isEnabled: false };
    }),
  };

  next();
};

export const validateClosurePeriodInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  const startDate = new Date(body.startDate);
  const endDate = new Date(body.endDate);

  if (!body.startDate || Number.isNaN(startDate.getTime())) {
    errors.push('A valid startDate is required');
  }
  if (!body.endDate || Number.isNaN(endDate.getTime())) {
    errors.push('A valid endDate is required');
  }
  if (!errors.length && endDate < startDate) {
    errors.push('endDate must be on or after startDate');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Closure period validation failed', errors));
  }

  req.sanitizedBody = {
    startDate,
    endDate,
    reason: typeof body.reason === 'string' ? body.reason.trim().slice(0, 300) : undefined,
  };

  next();
};

export const validateClosurePeriodIndexParam = (req, res, next) => {
  const index = Number(req.params.index);
  if (!Number.isInteger(index) || index < 0) {
    return next(ApiError.badRequest('A valid closure period index is required'));
  }
  next();
};
