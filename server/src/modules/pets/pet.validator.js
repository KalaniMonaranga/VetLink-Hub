import { ApiError } from '../../core/ApiError.js';
import { isValidObjectId } from '../../shared/validators/objectIdValidator.js';

const SPECIES_VALUES = ['dog', 'cat', 'bird', 'rabbit', 'other'];
const SEX_VALUES = ['male', 'female', 'unknown'];
const WEIGHT_UNIT_VALUES = ['kg', 'lb'];

const PROTECTED_FIELDS = ['petId', 'owner', 'passportCode', 'photo', 'createdAt', 'updatedAt', '_id', '__v'];

const ALLOWED_UPDATE_FIELDS = [
  'name',
  'species',
  'breed',
  'sex',
  'dateOfBirth',
  'colour',
  'weight',
  'microchipNumber',
  'ownerReportedAllergies',
  'ownerReportedConditions',
  'careNotes',
];

export const validatePetCreateInput = (req, res, next) => {
  const { name, species, sex, weight, dateOfBirth } = req.body;
  const errors = [];

  if (!name || !name.trim()) errors.push('Pet name is required');

  if (!species) {
    errors.push('Species is required');
  } else if (!SPECIES_VALUES.includes(species)) {
    errors.push(`Species must be one of: ${SPECIES_VALUES.join(', ')}`);
  }

  if (sex && !SEX_VALUES.includes(sex)) {
    errors.push(`Sex must be one of: ${SEX_VALUES.join(', ')}`);
  }

  if (weight?.value !== undefined && weight.value < 0) {
    errors.push('Weight value cannot be negative');
  }

  if (weight?.unit && !WEIGHT_UNIT_VALUES.includes(weight.unit)) {
    errors.push(`Weight unit must be one of: ${WEIGHT_UNIT_VALUES.join(', ')}`);
  }

  if (dateOfBirth && new Date(dateOfBirth) > new Date()) {
    errors.push('Date of birth cannot be in the future');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Pet validation failed', errors));
  }

  next();
};

export const validatePetUpdateInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  const attemptedProtectedFields = PROTECTED_FIELDS.filter((field) => field in body);
  if (attemptedProtectedFields.length > 0) {
    return next(
      ApiError.forbidden(
        `The following fields cannot be modified: ${attemptedProtectedFields.join(', ')}`
      )
    );
  }

  const { species, sex, weight, dateOfBirth } = body;

  if (species && !SPECIES_VALUES.includes(species)) {
    errors.push(`Species must be one of: ${SPECIES_VALUES.join(', ')}`);
  }

  if (sex && !SEX_VALUES.includes(sex)) {
    errors.push(`Sex must be one of: ${SEX_VALUES.join(', ')}`);
  }

  if (weight?.value !== undefined && weight.value < 0) {
    errors.push('Weight value cannot be negative');
  }

  if (weight?.unit && !WEIGHT_UNIT_VALUES.includes(weight.unit)) {
    errors.push(`Weight unit must be one of: ${WEIGHT_UNIT_VALUES.join(', ')}`);
  }

  if (dateOfBirth && new Date(dateOfBirth) > new Date()) {
    errors.push('Date of birth cannot be in the future');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Pet validation failed', errors));
  }

  req.sanitizedBody = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_UPDATE_FIELDS.includes(key))
  );

  next();
};

export const validatePetIdParam = (req, res, next) => {
  const { petId } = req.params;

  if (!petId || typeof petId !== 'string') {
    return next(ApiError.badRequest('A valid petId is required'));
  }

  next();
};

export const isValidMongoId = isValidObjectId;
