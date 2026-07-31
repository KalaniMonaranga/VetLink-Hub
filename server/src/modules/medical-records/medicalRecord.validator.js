import { ApiError } from '../../core/ApiError.js';
import { RECORD_TYPE_VALUES, DIAGNOSIS_STATUS_VALUES } from '../../shared/constants/medicalRecordTypes.js';

const PROTECTED_FIELDS = [
  'recordId',
  'pet',
  'owner',
  'veterinarian',
  'veterinarianProfile',
  'petSnapshot',
  'veterinarianSnapshot',
  'status',
  'signedAt',
  'signedBy',
  'contentHash',
  'createdAt',
  'updatedAt',
  'isDeleted',
  '_id',
  '__v',
];

const ALLOWED_WRITE_FIELDS = [
  'recordType',
  'visitDate',
  'chiefComplaint',
  'symptoms',
  'examinationFindings',
  'vitals',
  'diagnoses',
  'treatments',
  'procedures',
  'medicationsAdministered',
  'allergiesObserved',
  'clinicalNotes',
  'followUpInstructions',
  'nextReviewDate',
  'clinicSnapshot',
  'attachments',
];

const stripProtectedFields = (body, next) => {
  const attempted = PROTECTED_FIELDS.filter((field) => field in body);
  if (attempted.length > 0) {
    next(
      ApiError.forbidden(`The following fields cannot be modified: ${attempted.join(', ')}`)
    );
    return null;
  }
  return Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key))
  );
};

const validateDiagnoses = (diagnoses, errors) => {
  if (diagnoses === undefined) return;
  if (!Array.isArray(diagnoses)) {
    errors.push('diagnoses must be an array');
    return;
  }
  diagnoses.forEach((diagnosis, index) => {
    if (!diagnosis.name || !diagnosis.name.trim()) {
      errors.push(`diagnoses[${index}].name is required`);
    }
    if (!diagnosis.status || !DIAGNOSIS_STATUS_VALUES.includes(diagnosis.status)) {
      errors.push(
        `diagnoses[${index}].status must be one of: ${DIAGNOSIS_STATUS_VALUES.join(', ')}`
      );
    }
  });
};

export const validateMedicalRecordCreateInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  if (Object.keys(body).length === 0) {
    return next(ApiError.badRequest('Request body cannot be empty'));
  }

  const { recordType, visitDate, diagnoses, vitals } = body;

  if (!recordType || !RECORD_TYPE_VALUES.includes(recordType)) {
    errors.push(`recordType must be one of: ${RECORD_TYPE_VALUES.join(', ')}`);
  }

  if (!visitDate || Number.isNaN(new Date(visitDate).getTime())) {
    errors.push('A valid visitDate is required');
  }

  validateDiagnoses(diagnoses, errors);

  if (vitals) {
    ['temperatureC', 'heartRateBpm', 'respiratoryRateBpm', 'weightKg'].forEach((key) => {
      if (vitals[key] !== undefined && (typeof vitals[key] !== 'number' || vitals[key] < 0)) {
        errors.push(`vitals.${key} must be a non-negative number`);
      }
    });
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Medical record validation failed', errors));
  }

  const sanitized = stripProtectedFields(body, next);
  if (sanitized === null) return;

  req.sanitizedBody = sanitized;
  next();
};

export const validateMedicalRecordUpdateInput = (req, res, next) => {
  const body = req.body || {};

  if (Object.keys(body).length === 0) {
    return next(ApiError.badRequest('Request body cannot be empty'));
  }

  const errors = [];
  const { recordType, visitDate, diagnoses, vitals } = body;

  if (recordType !== undefined && !RECORD_TYPE_VALUES.includes(recordType)) {
    errors.push(`recordType must be one of: ${RECORD_TYPE_VALUES.join(', ')}`);
  }

  if (visitDate !== undefined && Number.isNaN(new Date(visitDate).getTime())) {
    errors.push('visitDate must be a valid date');
  }

  validateDiagnoses(diagnoses, errors);

  if (vitals) {
    ['temperatureC', 'heartRateBpm', 'respiratoryRateBpm', 'weightKg'].forEach((key) => {
      if (vitals[key] !== undefined && (typeof vitals[key] !== 'number' || vitals[key] < 0)) {
        errors.push(`vitals.${key} must be a non-negative number`);
      }
    });
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Medical record validation failed', errors));
  }

  const sanitized = stripProtectedFields(body, next);
  if (sanitized === null) return;

  req.sanitizedBody = sanitized;
  next();
};

export const validateAmendmentCreateInput = (req, res, next) => {
  const { reason, correctionSummary, correctedFields } = req.body || {};
  const errors = [];

  if (!reason || !reason.trim()) {
    errors.push('Amendment reason is required');
  }

  if (!correctionSummary || !correctionSummary.trim()) {
    errors.push('Correction summary is required');
  }

  if (
    !correctedFields ||
    typeof correctedFields !== 'object' ||
    Array.isArray(correctedFields) ||
    Object.keys(correctedFields).length === 0
  ) {
    errors.push('correctedFields must be an object with at least one field');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Amendment validation failed', errors));
  }

  next();
};

export const validateRecordIdParam = (req, res, next) => {
  const { recordId } = req.params;

  if (!recordId || typeof recordId !== 'string') {
    return next(ApiError.badRequest('A valid recordId is required'));
  }

  next();
};
