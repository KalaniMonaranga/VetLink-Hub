import { ApiError } from '../../core/ApiError.js';

const SPECIES_VALUES = ['dog', 'cat', 'bird', 'rabbit', 'other'];
const SEVERITY_VALUES = ['information', 'attention', 'important'];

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
  'species',
  'breed',
  'title',
  'description',
  'recommendedCheck',
  'recommendedIntervalDays',
  'minimumAgeMonths',
  'maximumAgeMonths',
  'severity',
  'disclaimer',
  'effectiveFrom',
  'effectiveTo',
];

export const validateBreedHealthRuleCreateInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  if (!body.species || !SPECIES_VALUES.includes(body.species)) {
    errors.push(`species must be one of: ${SPECIES_VALUES.join(', ')}`);
  }

  if (!body.breed || !body.breed.trim()) {
    errors.push('breed is required');
  }

  if (!body.title || !body.title.trim()) {
    errors.push('title is required');
  }

  if (body.severity !== undefined && !SEVERITY_VALUES.includes(body.severity)) {
    errors.push(`severity must be one of: ${SEVERITY_VALUES.join(', ')}`);
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Breed-health rule validation failed', errors));
  }

  req.sanitizedBody = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key))
  );

  next();
};

export const validateBreedHealthRuleUpdateInput = (req, res, next) => {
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

  if (body.severity !== undefined && !SEVERITY_VALUES.includes(body.severity)) {
    errors.push(`severity must be one of: ${SEVERITY_VALUES.join(', ')}`);
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Breed-health rule validation failed', errors));
  }

  req.sanitizedBody = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key))
  );

  next();
};

export const validateBreedRuleIdParam = (req, res, next) => {
  const { ruleId } = req.params;

  if (!ruleId || typeof ruleId !== 'string') {
    return next(ApiError.badRequest('A valid ruleId is required'));
  }

  next();
};
