import { ApiError } from '../../core/ApiError.js';

const PROTECTED_FIELDS = [
  'veterinarianId',
  'user',
  'verificationStatus',
  'reviewedBy',
  'reviewedAt',
  'submittedAt',
  'rejectionReason',
  '_id',
  '__v',
  'createdAt',
  'updatedAt',
];

const ALLOWED_UPDATE_FIELDS = [
  'doctorRegistrationNumber',
  'nic',
  'qualifications',
  'specialization',
  'yearsOfExperience',
  'phone',
  'clinicName',
  'clinicAddress',
];

export const validateVeterinarianUpdateInput = (req, res, next) => {
  const body = req.body || {};

  const attemptedProtectedFields = PROTECTED_FIELDS.filter((field) => field in body);
  if (attemptedProtectedFields.length > 0) {
    return next(
      ApiError.forbidden(
        `The following fields cannot be modified: ${attemptedProtectedFields.join(', ')}`
      )
    );
  }

  const errors = [];
  const { yearsOfExperience, qualifications } = body;

  if (yearsOfExperience !== undefined && yearsOfExperience < 0) {
    errors.push('Years of experience cannot be negative');
  }

  if (qualifications !== undefined && !Array.isArray(qualifications)) {
    errors.push('Qualifications must be an array of strings');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Veterinarian profile validation failed', errors));
  }

  req.sanitizedBody = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_UPDATE_FIELDS.includes(key))
  );

  next();
};
