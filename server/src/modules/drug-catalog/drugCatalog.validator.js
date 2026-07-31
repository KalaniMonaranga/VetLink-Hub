import { ApiError } from '../../core/ApiError.js';

const PROTECTED_FIELDS = [
  'drugId',
  'version',
  'isActive',
  'createdBy',
  'updatedBy',
  'createdAt',
  'updatedAt',
  '_id',
  '__v',
];

const ALLOWED_WRITE_FIELDS = [
  'medicationName',
  'genericName',
  'aliases',
  'drugClass',
  'speciesRestrictions',
  'description',
  'disclaimer',
  'effectiveFrom',
  'effectiveTo',
];

export const validateDrugCatalogCreateInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  if (!body.medicationName || !body.medicationName.trim()) {
    errors.push('medicationName is required');
  }

  if (body.aliases !== undefined && !Array.isArray(body.aliases)) {
    errors.push('aliases must be an array of strings');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Drug catalog validation failed', errors));
  }

  req.sanitizedBody = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key))
  );

  next();
};

export const validateDrugCatalogUpdateInput = (req, res, next) => {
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

  req.sanitizedBody = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key))
  );

  next();
};

export const validateDrugIdParam = (req, res, next) => {
  const { drugId } = req.params;

  if (!drugId || typeof drugId !== 'string') {
    return next(ApiError.badRequest('A valid drugId is required'));
  }

  next();
};
