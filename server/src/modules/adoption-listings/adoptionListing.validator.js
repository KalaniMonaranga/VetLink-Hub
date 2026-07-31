import { ApiError } from '../../core/ApiError.js';
import { ADOPTION_LISTING_STATUS_VALUES } from '../../shared/constants/adoptionStatuses.js';

const SPECIES_VALUES = ['dog', 'cat', 'bird', 'rabbit', 'other'];
const SEX_VALUES = ['male', 'female', 'unknown'];
const MAX_LIMIT = 100;
const DEFAULT_LIMIT = 25;

const PROTECTED_FIELDS = [
  'adoptionListingId',
  'provider',
  'providerProfile',
  'status',
  'publishedAt',
  'reservedAt',
  'adoptedAt',
  'createdAt',
  'updatedAt',
  'isActive',
  '_id',
  '__v',
];

const ALLOWED_WRITE_FIELDS = [
  'petName',
  'species',
  'breed',
  'sex',
  'estimatedDateOfBirth',
  'colour',
  'description',
  'vaccinationSummary',
  'healthNotes',
  'temperament',
  'specialCareNeeds',
  'adoptionFee',
  'location',
  'images',
];

const validateCommon = (body, errors) => {
  if (body.species !== undefined && !SPECIES_VALUES.includes(body.species)) {
    errors.push(`species must be one of: ${SPECIES_VALUES.join(', ')}`);
  }

  if (body.sex !== undefined && !SEX_VALUES.includes(body.sex)) {
    errors.push(`sex must be one of: ${SEX_VALUES.join(', ')}`);
  }

  if (body.adoptionFee?.amount !== undefined) {
    if (typeof body.adoptionFee.amount !== 'number' || body.adoptionFee.amount < 0) {
      errors.push('adoptionFee.amount must be zero or greater');
    }
  }

  if (body.adoptionFee?.currency !== undefined && body.adoptionFee.currency !== 'LKR') {
    errors.push('adoptionFee.currency must be LKR');
  }
};

export const validateAdoptionListingCreateInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  validateCommon(body, errors);

  if (errors.length > 0) {
    return next(ApiError.badRequest('Adoption listing validation failed', errors));
  }

  req.sanitizedBody = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key))
  );

  next();
};

export const validateAdoptionListingUpdateInput = (req, res, next) => {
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
  validateCommon(body, errors);

  if (errors.length > 0) {
    return next(ApiError.badRequest('Adoption listing validation failed', errors));
  }

  req.sanitizedBody = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key))
  );

  next();
};

export const validateAdoptionListingIdParam = (req, res, next) => {
  const { adoptionListingId } = req.params;

  if (!adoptionListingId || typeof adoptionListingId !== 'string') {
    return next(ApiError.badRequest('A valid adoptionListingId is required'));
  }

  next();
};

export const validateAdminModerationInput = (req, res, next) => {
  const { moderationReason } = req.body || {};

  if (!moderationReason || !String(moderationReason).trim()) {
    return next(ApiError.badRequest('A moderationReason is required'));
  }

  next();
};

export const validateAdminAdoptionListingQuery = (req, res, next) => {
  const { page, limit, species, status, providerId, search } = req.query;
  const errors = [];

  const parsedPage = page !== undefined ? Number(page) : 1;
  const parsedLimit = limit !== undefined ? Number(limit) : DEFAULT_LIMIT;

  if (!Number.isInteger(parsedPage) || parsedPage < 1) {
    errors.push('page must be a positive integer');
  }

  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > MAX_LIMIT) {
    errors.push(`limit must be an integer between 1 and ${MAX_LIMIT}`);
  }

  if (species !== undefined && !SPECIES_VALUES.includes(species)) {
    errors.push(`species must be one of: ${SPECIES_VALUES.join(', ')}`);
  }

  if (status !== undefined && !ADOPTION_LISTING_STATUS_VALUES.includes(status)) {
    errors.push(`status must be one of: ${ADOPTION_LISTING_STATUS_VALUES.join(', ')}`);
  }

  if (search !== undefined && String(search).length > 200) {
    errors.push('search must be 200 characters or fewer');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Adoption listing query validation failed', errors));
  }

  req.parsedQuery = {
    page: parsedPage,
    limit: parsedLimit,
    species,
    status,
    providerId,
    search: search ? String(search).trim() : undefined,
  };

  next();
};
