import { ApiError } from '../../core/ApiError.js';
import { TRIAGE_RISK_LEVEL_VALUES } from '../../shared/constants/triageRiskLevels.js';

const SPECIES_VALUES = ['dog', 'cat', 'bird', 'rabbit', 'other'];

const PROTECTED_FIELDS = [
  'ruleId',
  'ruleFamilyId',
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
  'title',
  'description',
  'symptomCodes',
  'species',
  'minimumAgeMonths',
  'maximumAgeMonths',
  'pregnancyApplicable',
  'chronicConditionCodes',
  'requiredAnswers',
  'excludedAnswers',
  'riskLevel',
  'score',
  'isRedFlag',
  'urgencyMessage',
  'safeFirstAidGuidance',
  'recommendedAction',
  'disclaimer',
  'effectiveFrom',
  'effectiveTo',
];

// Answer maps (requiredAnswers/excludedAnswers) are plain data: each value
// must be a primitive or an array of primitives. This is the allow-list
// that prevents anything resembling an operator, function, or nested
// executable structure from ever being stored — the engine only ever does
// straightforward equality/includes checks against these values.
const isPlainAnswerValue = (value) => {
  if (Array.isArray(value)) {
    return value.every((item) => ['string', 'number', 'boolean'].includes(typeof item));
  }
  return ['string', 'number', 'boolean'].includes(typeof value);
};

const validateAnswerMap = (map, fieldName, errors) => {
  if (map === undefined) return;

  if (typeof map !== 'object' || map === null || Array.isArray(map)) {
    errors.push(`${fieldName} must be a plain object`);
    return;
  }

  for (const [key, value] of Object.entries(map)) {
    if (typeof key !== 'string' || key.startsWith('$') || key.includes('.')) {
      errors.push(`${fieldName} contains a disallowed key: ${key}`);
      continue;
    }
    if (!isPlainAnswerValue(value)) {
      errors.push(`${fieldName}.${key} must be a string, number, boolean, or array of those`);
    }
  }
};

const validateCommonFields = (body, errors) => {
  if (body.species !== undefined) {
    const species = Array.isArray(body.species) ? body.species : [body.species];
    if (!species.every((s) => SPECIES_VALUES.includes(s))) {
      errors.push(`species must only contain: ${SPECIES_VALUES.join(', ')}`);
    }
  }

  if (body.riskLevel !== undefined && !TRIAGE_RISK_LEVEL_VALUES.includes(body.riskLevel)) {
    errors.push(`riskLevel must be one of: ${TRIAGE_RISK_LEVEL_VALUES.join(', ')}`);
  }

  if (body.score !== undefined && (typeof body.score !== 'number' || body.score < 0)) {
    errors.push('score must be a number greater than or equal to zero');
  }

  if (
    body.minimumAgeMonths !== undefined &&
    body.maximumAgeMonths !== undefined &&
    body.minimumAgeMonths > body.maximumAgeMonths
  ) {
    errors.push('minimumAgeMonths cannot be greater than maximumAgeMonths');
  }

  validateAnswerMap(body.requiredAnswers, 'requiredAnswers', errors);
  validateAnswerMap(body.excludedAnswers, 'excludedAnswers', errors);
};

const sanitize = (body) =>
  Object.fromEntries(Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key)));

export const validateTriageRuleCreateInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  if (!body.title || !body.title.trim()) {
    errors.push('title is required');
  }

  if (!body.riskLevel || !TRIAGE_RISK_LEVEL_VALUES.includes(body.riskLevel)) {
    errors.push(`riskLevel must be one of: ${TRIAGE_RISK_LEVEL_VALUES.join(', ')}`);
  }

  if (body.score === undefined || typeof body.score !== 'number' || body.score < 0) {
    errors.push('score is required and must be a number greater than or equal to zero');
  }

  validateCommonFields(body, errors);

  if (errors.length > 0) {
    return next(ApiError.badRequest('Triage rule validation failed', errors));
  }

  req.sanitizedBody = sanitize(body);
  next();
};

export const validateTriageRuleUpdateInput = (req, res, next) => {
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
  validateCommonFields(body, errors);

  if (errors.length > 0) {
    return next(ApiError.badRequest('Triage rule validation failed', errors));
  }

  req.sanitizedBody = sanitize(body);
  next();
};

export const validateTriageRuleIdParam = (req, res, next) => {
  const { ruleId } = req.params;

  if (!ruleId || typeof ruleId !== 'string') {
    return next(ApiError.badRequest('A valid ruleId is required'));
  }

  next();
};
