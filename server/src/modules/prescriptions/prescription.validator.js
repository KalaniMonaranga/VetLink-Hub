import { ApiError } from '../../core/ApiError.js';

const PROTECTED_FIELDS = [
  'prescriptionId',
  'pet',
  'owner',
  'veterinarian',
  'veterinarianProfile',
  'petSnapshot',
  'veterinarianSnapshot',
  'status',
  'conflictCheck',
  'acknowledgedConflictAlerts',
  'signedAt',
  'signedBy',
  'contentHash',
  'cancelledAt',
  'isDeleted',
  'createdAt',
  'updatedAt',
  '_id',
  '__v',
];

const ALLOWED_WRITE_FIELDS = [
  'relatedMedicalRecord',
  'prescribedDate',
  'startDate',
  'endDate',
  'items',
  'clinicalReason',
  'veterinarianNotes',
];

const validateItems = (items, errors) => {
  if (!Array.isArray(items) || items.length === 0) {
    errors.push('items must be a non-empty array');
    return;
  }

  const seenNames = new Set();

  items.forEach((item, index) => {
    if (!item.medicationName || !item.medicationName.trim()) {
      errors.push(`items[${index}].medicationName is required`);
      return;
    }

    const normalized = item.medicationName.trim().toLowerCase();
    if (seenNames.has(normalized)) {
      errors.push(`items[${index}].medicationName is a duplicate within this request`);
    }
    seenNames.add(normalized);
  });
};

const validateDateRange = (startDate, endDate, errors) => {
  if (startDate && Number.isNaN(new Date(startDate).getTime())) {
    errors.push('startDate must be a valid date');
  }

  if (endDate && Number.isNaN(new Date(endDate).getTime())) {
    errors.push('endDate must be a valid date');
  }

  if (
    startDate &&
    endDate &&
    !Number.isNaN(new Date(startDate).getTime()) &&
    !Number.isNaN(new Date(endDate).getTime()) &&
    new Date(endDate) <= new Date(startDate)
  ) {
    errors.push('endDate must be after startDate');
  }
};

export const validatePrescriptionCreateInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  if (Object.keys(body).length === 0) {
    return next(ApiError.badRequest('Request body cannot be empty'));
  }

  validateItems(body.items, errors);
  validateDateRange(body.startDate, body.endDate, errors);

  if (errors.length > 0) {
    return next(ApiError.badRequest('Prescription validation failed', errors));
  }

  req.sanitizedBody = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key))
  );

  next();
};

export const validatePrescriptionUpdateInput = (req, res, next) => {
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

  if (body.items !== undefined) {
    validateItems(body.items, errors);
  }
  validateDateRange(body.startDate, body.endDate, errors);

  if (errors.length > 0) {
    return next(ApiError.badRequest('Prescription validation failed', errors));
  }

  req.sanitizedBody = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key))
  );

  next();
};

export const validateCheckConflictsInput = (req, res, next) => {
  const items = req.body?.items;
  const errors = [];

  validateItems(items, errors);

  if (errors.length > 0) {
    return next(ApiError.badRequest('Conflict check validation failed', errors));
  }

  next();
};

export const validatePrescriptionIdParam = (req, res, next) => {
  const { prescriptionId } = req.params;

  if (!prescriptionId || typeof prescriptionId !== 'string') {
    return next(ApiError.badRequest('A valid prescriptionId is required'));
  }

  next();
};

export const validateCancelInput = (req, res, next) => {
  const { cancellationReason } = req.body || {};

  if (!cancellationReason || !cancellationReason.trim()) {
    return next(ApiError.badRequest('A cancellationReason is required'));
  }

  next();
};
