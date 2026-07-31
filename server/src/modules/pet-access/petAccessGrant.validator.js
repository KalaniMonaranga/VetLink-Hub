import { ApiError } from '../../core/ApiError.js';

const VETERINARIAN_ID_REGEX = /^VET-\d{6}$/;

export const validateAccessGrantCreateInput = (req, res, next) => {
  const { veterinarianId, expiresAt } = req.body || {};
  const errors = [];

  if (!veterinarianId || !VETERINARIAN_ID_REGEX.test(veterinarianId)) {
    errors.push('A valid veterinarianId is required (format: VET-000000)');
  }

  if (!expiresAt || Number.isNaN(new Date(expiresAt).getTime())) {
    errors.push('A valid expiresAt date is required');
  } else if (new Date(expiresAt) <= new Date()) {
    errors.push('expiresAt must be a future date');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Access grant validation failed', errors));
  }

  next();
};

export const validateAccessGrantIdParam = (req, res, next) => {
  const { accessGrantId } = req.params;

  if (!accessGrantId || typeof accessGrantId !== 'string') {
    return next(ApiError.badRequest('A valid accessGrantId is required'));
  }

  next();
};
