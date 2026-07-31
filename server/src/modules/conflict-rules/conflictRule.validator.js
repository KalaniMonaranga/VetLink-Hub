import { ApiError } from '../../core/ApiError.js';
import { CONFLICT_TYPE_VALUES } from '../../shared/constants/conflictTypes.js';
import { CONFLICT_SEVERITY_VALUES, CONFLICT_SEVERITY } from '../../shared/constants/conflictSeverities.js';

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
  'conflictType',
  'medicationCodes',
  'allergyTerms',
  'conditionTerms',
  'applicableSpecies',
  'severity',
  'title',
  'description',
  'veterinarianGuidance',
  'requiresAcknowledgement',
  'disclaimer',
  'effectiveFrom',
  'effectiveTo',
];

const normalizeSeverityRequirement = (body) => {
  if (body.severity === CONFLICT_SEVERITY.CRITICAL) {
    body.requiresAcknowledgement = true;
  }
  return body;
};

export const validateConflictRuleCreateInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  if (!body.conflictType || !CONFLICT_TYPE_VALUES.includes(body.conflictType)) {
    errors.push(`conflictType must be one of: ${CONFLICT_TYPE_VALUES.join(', ')}`);
  }

  if (!body.severity || !CONFLICT_SEVERITY_VALUES.includes(body.severity)) {
    errors.push(`severity must be one of: ${CONFLICT_SEVERITY_VALUES.join(', ')}`);
  }

  if (!body.title || !body.title.trim()) {
    errors.push('title is required');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Conflict rule validation failed', errors));
  }

  req.sanitizedBody = normalizeSeverityRequirement(
    Object.fromEntries(Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key)))
  );

  next();
};

export const validateConflictRuleUpdateInput = (req, res, next) => {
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

  if (body.conflictType !== undefined && !CONFLICT_TYPE_VALUES.includes(body.conflictType)) {
    errors.push(`conflictType must be one of: ${CONFLICT_TYPE_VALUES.join(', ')}`);
  }

  if (body.severity !== undefined && !CONFLICT_SEVERITY_VALUES.includes(body.severity)) {
    errors.push(`severity must be one of: ${CONFLICT_SEVERITY_VALUES.join(', ')}`);
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Conflict rule validation failed', errors));
  }

  req.sanitizedBody = normalizeSeverityRequirement(
    Object.fromEntries(Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key)))
  );

  next();
};

export const validateConflictRuleIdParam = (req, res, next) => {
  const { ruleId } = req.params;

  if (!ruleId || typeof ruleId !== 'string') {
    return next(ApiError.badRequest('A valid ruleId is required'));
  }

  next();
};
