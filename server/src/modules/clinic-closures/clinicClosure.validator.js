import { ApiError } from '../../core/ApiError.js';

const PROTECTED_FIELDS = [
  'closureId',
  'clinic',
  'isActive',
  'createdBy',
  'createdAt',
  'updatedAt',
  '_id',
  '__v',
];

const ALLOWED_WRITE_FIELDS = ['veterinarianId', 'startAt', 'endAt', 'reason'];

export const validateClosureCreateInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  if (!body.startAt || Number.isNaN(new Date(body.startAt).getTime())) {
    errors.push('A valid startAt is required');
  }

  if (!body.endAt || Number.isNaN(new Date(body.endAt).getTime())) {
    errors.push('A valid endAt is required');
  }

  if (
    body.startAt &&
    body.endAt &&
    !Number.isNaN(new Date(body.startAt).getTime()) &&
    !Number.isNaN(new Date(body.endAt).getTime()) &&
    new Date(body.endAt) <= new Date(body.startAt)
  ) {
    errors.push('endAt must be after startAt');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Clinic closure validation failed', errors));
  }

  req.sanitizedBody = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key))
  );

  next();
};

export const validateClosureUpdateInput = (req, res, next) => {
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

  if (body.startAt !== undefined && Number.isNaN(new Date(body.startAt).getTime())) {
    errors.push('startAt must be a valid date');
  }

  if (body.endAt !== undefined && Number.isNaN(new Date(body.endAt).getTime())) {
    errors.push('endAt must be a valid date');
  }

  if (
    body.startAt &&
    body.endAt &&
    !Number.isNaN(new Date(body.startAt).getTime()) &&
    !Number.isNaN(new Date(body.endAt).getTime()) &&
    new Date(body.endAt) <= new Date(body.startAt)
  ) {
    errors.push('endAt must be after startAt');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Clinic closure validation failed', errors));
  }

  req.sanitizedBody = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key))
  );

  next();
};

export const validateClosureIdParam = (req, res, next) => {
  const { closureId } = req.params;

  if (!closureId || typeof closureId !== 'string') {
    return next(ApiError.badRequest('A valid closureId is required'));
  }

  next();
};
