import { ApiError } from '../../core/ApiError.js';

const PROTECTED_FIELDS = [
  'weightRecordId',
  'pet',
  'owner',
  'recordedBy',
  'recordedByRole',
  'isVerified',
  'veterinarianProfile',
  'createdAt',
  'updatedAt',
  '_id',
  '__v',
];

export const validateWeightRecordCreateInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  const attempted = PROTECTED_FIELDS.filter((field) => field in body);
  if (attempted.length > 0) {
    return next(
      ApiError.forbidden(`The following fields cannot be set directly: ${attempted.join(', ')}`)
    );
  }

  if (body.weightKg === undefined || typeof body.weightKg !== 'number' || body.weightKg <= 0) {
    errors.push('weightKg must be a number greater than zero');
  }

  if (body.recordedAt && Number.isNaN(new Date(body.recordedAt).getTime())) {
    errors.push('recordedAt must be a valid date');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Weight record validation failed', errors));
  }

  req.sanitizedBody = {
    weightKg: body.weightKg,
    recordedAt: body.recordedAt,
    notes: body.notes,
  };

  next();
};
