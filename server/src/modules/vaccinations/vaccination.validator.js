import { ApiError } from '../../core/ApiError.js';

const PROTECTED_FIELDS = [
  'vaccinationId',
  'pet',
  'owner',
  'veterinarian',
  'veterinarianProfile',
  'verificationStatus',
  'verifiedBy',
  'verifiedAt',
  'source',
  'createdByUser',
  'createdAt',
  'updatedAt',
  'isActive',
  '_id',
  '__v',
];

const ALLOWED_WRITE_FIELDS = [
  'vaccineName',
  'vaccineCode',
  'manufacturer',
  'batchNumber',
  'administeredDate',
  'nextDueDate',
  'doseNumber',
  'administrationRoute',
  'clinicName',
  'notes',
];

const validateCommonFields = (body, errors) => {
  const { administeredDate, nextDueDate } = body;

  if (!administeredDate || Number.isNaN(new Date(administeredDate).getTime())) {
    errors.push('A valid administeredDate is required');
  }

  if (nextDueDate && Number.isNaN(new Date(nextDueDate).getTime())) {
    errors.push('nextDueDate must be a valid date');
  }

  if (
    administeredDate &&
    nextDueDate &&
    !Number.isNaN(new Date(administeredDate).getTime()) &&
    !Number.isNaN(new Date(nextDueDate).getTime()) &&
    new Date(nextDueDate) <= new Date(administeredDate)
  ) {
    errors.push('nextDueDate must be after administeredDate');
  }
};

export const validateVaccinationCreateInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  if (Object.keys(body).length === 0) {
    return next(ApiError.badRequest('Request body cannot be empty'));
  }

  if (!body.vaccineName || !body.vaccineName.trim()) {
    errors.push('vaccineName is required');
  }

  validateCommonFields(body, errors);

  if (errors.length > 0) {
    return next(ApiError.badRequest('Vaccination validation failed', errors));
  }

  req.sanitizedBody = Object.fromEntries(
    Object.entries(body).filter(
      ([key]) => ALLOWED_WRITE_FIELDS.includes(key) || key === 'vaccineName'
    )
  );

  next();
};

export const validateVaccinationUpdateInput = (req, res, next) => {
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
  validateCommonFields({ administeredDate: body.administeredDate ?? new Date(), ...body }, errors);

  if (errors.length > 0) {
    return next(ApiError.badRequest('Vaccination validation failed', errors));
  }

  req.sanitizedBody = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key))
  );

  next();
};

export const validateVaccinationIdParam = (req, res, next) => {
  const { vaccinationId } = req.params;

  if (!vaccinationId || typeof vaccinationId !== 'string') {
    return next(ApiError.badRequest('A valid vaccinationId is required'));
  }

  next();
};
