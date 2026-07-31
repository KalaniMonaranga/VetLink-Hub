import { ApiError } from '../../core/ApiError.js';
import { CLINIC_STAFF_ROLE_VALUES } from '../../shared/constants/clinicStatuses.js';

const VETERINARIAN_ID_REGEX = /^VET-\d{6}$/;

export const validateInviteStaffInput = (req, res, next) => {
  const { veterinarianId, staffRole } = req.body || {};
  const errors = [];

  if (!veterinarianId || !VETERINARIAN_ID_REGEX.test(veterinarianId)) {
    errors.push('A valid veterinarianId is required (format: VET-000000)');
  }

  if (!staffRole || !CLINIC_STAFF_ROLE_VALUES.includes(staffRole)) {
    errors.push(`staffRole must be one of: ${CLINIC_STAFF_ROLE_VALUES.join(', ')}`);
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Clinic staff validation failed', errors));
  }

  next();
};

export const validateClinicStaffIdParam = (req, res, next) => {
  const { clinicStaffId } = req.params;

  if (!clinicStaffId || typeof clinicStaffId !== 'string') {
    return next(ApiError.badRequest('A valid clinicStaffId is required'));
  }

  next();
};
