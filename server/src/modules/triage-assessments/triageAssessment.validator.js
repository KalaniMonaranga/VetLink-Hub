import { ApiError } from '../../core/ApiError.js';

const PUBLIC_PAYLOAD_MAX_BYTES = 20_000;

const PROTECTED_FIELDS = [
  'triageAssessmentId',
  'owner',
  'pet',
  'emergencyRequest',
  'source',
  'inputSnapshot',
  'petSnapshot',
  'assessmentStatus',
  'riskLevel',
  'totalScore',
  'matchedRules',
  'redFlags',
  'reasons',
  'safeFirstAidGuidance',
  'recommendedAction',
  'clinicSearchRecommended',
  'emergencyRequestSuggested',
  'rulesetVersion',
  'disclaimer',
  'assessedAt',
  'supersededBy',
  'createdAt',
  'updatedAt',
  '_id',
  '__v',
];

const ALLOWED_QUESTIONNAIRE_FIELDS = [
  'species',
  'breed',
  'ageMonths',
  'weightKg',
  'symptomCodes',
  'symptomDuration',
  'symptomFrequency',
  'consciousnessStatus',
  'breathingStatus',
  'bleedingStatus',
  'trauma',
  'possibleIngestion',
  'mobilityStatus',
  'repeatedVomitingOrDiarrhoea',
  'seizure',
  'painBehaviour',
  'pregnancyStatus',
  'chronicConditionCodes',
  'additionalDescription',
];

const sanitizeQuestionnaireInput = (body) =>
  Object.fromEntries(Object.entries(body).filter(([key]) => ALLOWED_QUESTIONNAIRE_FIELDS.includes(key)));

const validatePayloadSize = (body, maxBytes) => {
  const size = Buffer.byteLength(JSON.stringify(body || {}), 'utf-8');
  return size <= maxBytes;
};

export const validatePublicTriageAssessInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  if (!validatePayloadSize(body, PUBLIC_PAYLOAD_MAX_BYTES)) {
    return next(ApiError.badRequest('Request payload is too large'));
  }

  const attempted = PROTECTED_FIELDS.filter((field) => field in body);
  if (attempted.length > 0) {
    return next(
      ApiError.forbidden(`The following fields cannot be set directly: ${attempted.join(', ')}`)
    );
  }

  if (!body.species || typeof body.species !== 'string') {
    errors.push('species is required');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Triage assessment validation failed', errors));
  }

  req.sanitizedBody = sanitizeQuestionnaireInput(body);
  next();
};

export const validateOwnerTriageAssessInput = (req, res, next) => {
  const body = req.body || {};

  const attempted = PROTECTED_FIELDS.filter((field) => field in body);
  if (attempted.length > 0) {
    return next(
      ApiError.forbidden(`The following fields cannot be set directly: ${attempted.join(', ')}`)
    );
  }

  req.sanitizedBody = sanitizeQuestionnaireInput(body);
  next();
};

export const validateTriageAssessmentIdParam = (req, res, next) => {
  const { triageAssessmentId } = req.params;

  if (!triageAssessmentId || typeof triageAssessmentId !== 'string') {
    return next(ApiError.badRequest('A valid triageAssessmentId is required'));
  }

  next();
};

export const validateCreateEmergencyRequestFromAssessmentInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  if (body.confirmed !== true) {
    errors.push('Explicit confirmation (confirmed: true) is required to create an emergency request');
  }

  const lat = Number(body.latitude);
  const lng = Number(body.longitude);

  if (body.latitude === undefined || Number.isNaN(lat) || lat < -90 || lat > 90) {
    errors.push('A valid latitude between -90 and 90 is required');
  }

  if (body.longitude === undefined || Number.isNaN(lng) || lng < -180 || lng > 180) {
    errors.push('A valid longitude between -180 and 180 is required');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Emergency request creation validation failed', errors));
  }

  req.sanitizedBody = {
    confirmed: true,
    latitude: lat,
    longitude: lng,
    addressText: typeof body.addressText === 'string' ? body.addressText.trim() : undefined,
  };

  next();
};
