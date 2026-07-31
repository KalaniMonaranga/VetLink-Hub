import { ApiError } from '../../core/ApiError.js';
import { DAY_OF_WEEK_VALUES } from '../../shared/constants/clinicStatuses.js';
import { APPOINTMENT_SERVICE_VALUES } from '../../shared/constants/appointmentServices.js';

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

const PROTECTED_FIELDS = [
  'availabilityRuleId',
  'clinic',
  'isActive',
  'createdBy',
  'updatedBy',
  'createdAt',
  'updatedAt',
  '_id',
  '__v',
];

const ALLOWED_WRITE_FIELDS = [
  'veterinarianId',
  'service',
  'dayOfWeek',
  'startTime',
  'endTime',
  'slotDurationMinutes',
  'bufferMinutes',
  'timezone',
  'effectiveFrom',
  'effectiveTo',
];

const validateCommon = (body, errors) => {
  if (body.service !== undefined && !APPOINTMENT_SERVICE_VALUES.includes(body.service)) {
    errors.push(`service must be one of: ${APPOINTMENT_SERVICE_VALUES.join(', ')}`);
  }

  if (body.dayOfWeek !== undefined && !DAY_OF_WEEK_VALUES.includes(body.dayOfWeek)) {
    errors.push(`dayOfWeek must be one of: ${DAY_OF_WEEK_VALUES.join(', ')}`);
  }

  if (body.startTime !== undefined && !TIME_REGEX.test(body.startTime)) {
    errors.push('startTime must be in HH:mm format');
  }

  if (body.endTime !== undefined && !TIME_REGEX.test(body.endTime)) {
    errors.push('endTime must be in HH:mm format');
  }

  if (
    body.startTime &&
    body.endTime &&
    TIME_REGEX.test(body.startTime) &&
    TIME_REGEX.test(body.endTime) &&
    body.startTime >= body.endTime
  ) {
    errors.push('startTime must be earlier than endTime');
  }

  if (
    body.slotDurationMinutes !== undefined &&
    (body.slotDurationMinutes < 10 || body.slotDurationMinutes > 240)
  ) {
    errors.push('slotDurationMinutes must be between 10 and 240');
  }

  if (
    body.bufferMinutes !== undefined &&
    (body.bufferMinutes < 0 || body.bufferMinutes > 120)
  ) {
    errors.push('bufferMinutes must be between 0 and 120');
  }
};

export const validateAvailabilityRuleCreateInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  if (!body.service) errors.push('service is required');
  if (!body.dayOfWeek) errors.push('dayOfWeek is required');
  if (!body.startTime) errors.push('startTime is required');
  if (!body.endTime) errors.push('endTime is required');
  if (!body.slotDurationMinutes) errors.push('slotDurationMinutes is required');

  validateCommon(body, errors);

  if (errors.length > 0) {
    return next(ApiError.badRequest('Availability rule validation failed', errors));
  }

  req.sanitizedBody = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key))
  );

  next();
};

export const validateAvailabilityRuleUpdateInput = (req, res, next) => {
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
  validateCommon(body, errors);

  if (errors.length > 0) {
    return next(ApiError.badRequest('Availability rule validation failed', errors));
  }

  req.sanitizedBody = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key))
  );

  next();
};

export const validateAvailabilityRuleIdParam = (req, res, next) => {
  const { availabilityRuleId } = req.params;

  if (!availabilityRuleId || typeof availabilityRuleId !== 'string') {
    return next(ApiError.badRequest('A valid availabilityRuleId is required'));
  }

  next();
};
