import { ApiError } from '../../core/ApiError.js';

const SPECIES_VALUES = ['dog', 'cat', 'bird', 'rabbit', 'other'];

const PROTECTED_FIELDS = [
  'ruleId',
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
  'vaccineName',
  'vaccineCode',
  'species',
  'breed',
  'minimumAgeWeeks',
  'maximumAgeWeeks',
  'initialDoseCount',
  'intervalDays',
  'boosterIntervalDays',
  'required',
  'description',
  'disclaimer',
  'effectiveFrom',
  'effectiveTo',
];

export const validateVaccinationRuleCreateInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  if (!body.vaccineName || !body.vaccineName.trim()) {
    errors.push('vaccineName is required');
  }

  if (!body.species || !SPECIES_VALUES.includes(body.species)) {
    errors.push(`species must be one of: ${SPECIES_VALUES.join(', ')}`);
  }

  if (
    body.minimumAgeWeeks !== undefined &&
    body.maximumAgeWeeks !== undefined &&
    body.minimumAgeWeeks > body.maximumAgeWeeks
  ) {
    errors.push('minimumAgeWeeks cannot be greater than maximumAgeWeeks');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Vaccination rule validation failed', errors));
  }

  req.sanitizedBody = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key))
  );

  next();
};

export const validateVaccinationRuleUpdateInput = (req, res, next) => {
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

  if (body.species !== undefined && !SPECIES_VALUES.includes(body.species)) {
    errors.push(`species must be one of: ${SPECIES_VALUES.join(', ')}`);
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Vaccination rule validation failed', errors));
  }

  req.sanitizedBody = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key))
  );

  next();
};

export const validateRuleIdParam = (req, res, next) => {
  const { ruleId } = req.params;

  if (!ruleId || typeof ruleId !== 'string') {
    return next(ApiError.badRequest('A valid ruleId is required'));
  }

  next();
};
