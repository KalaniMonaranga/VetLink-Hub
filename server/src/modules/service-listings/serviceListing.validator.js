import { ApiError } from '../../core/ApiError.js';
import { SERVICE_CATEGORY_VALUES, SUPPORTED_SPECIES_VALUES, PRICING_UNIT_VALUES } from '../../shared/constants/marketplaceCategories.js';
import { SERVICE_LISTING_STATUS_VALUES } from '../../shared/constants/serviceBookingStatuses.js';

const MAX_LIMIT = 100;
const DEFAULT_LIMIT = 25;

const PROTECTED_FIELDS = [
  'serviceListingId',
  'provider',
  'providerProfile',
  'status',
  'rejectionReason',
  'publishedAt',
  'createdAt',
  'updatedAt',
  'isActive',
  '_id',
  '__v',
];

const ALLOWED_WRITE_FIELDS = [
  'title',
  'category',
  'description',
  'supportedSpecies',
  'price',
  'durationMinutes',
  'serviceLocation',
  'address',
  'location',
  'images',
  'availabilityNotes',
];

const validateCommon = (body, errors) => {
  if (body.category !== undefined && !SERVICE_CATEGORY_VALUES.includes(body.category)) {
    errors.push(`category must be one of: ${SERVICE_CATEGORY_VALUES.join(', ')}`);
  }

  if (body.supportedSpecies !== undefined) {
    const invalid = body.supportedSpecies.filter((s) => !SUPPORTED_SPECIES_VALUES.includes(s));
    if (invalid.length > 0) errors.push(`Invalid supportedSpecies values: ${invalid.join(', ')}`);
  }

  if (body.price !== undefined) {
    if (body.price.amount !== undefined && (typeof body.price.amount !== 'number' || body.price.amount < 0)) {
      errors.push('price.amount must be zero or greater');
    }
    if (body.price.currency !== undefined && body.price.currency !== 'LKR') {
      errors.push('price.currency must be LKR');
    }
    if (body.price.pricingUnit !== undefined && !PRICING_UNIT_VALUES.includes(body.price.pricingUnit)) {
      errors.push(`price.pricingUnit must be one of: ${PRICING_UNIT_VALUES.join(', ')}`);
    }
  }

  if (body.location?.coordinates !== undefined) {
    const [lng, lat] = body.location.coordinates;
    if (body.location.coordinates.length !== 2) {
      errors.push('location.coordinates must contain exactly [longitude, latitude]');
    } else {
      if (typeof lng !== 'number' || lng < -180 || lng > 180) {
        errors.push('longitude must be a number between -180 and 180');
      }
      if (typeof lat !== 'number' || lat < -90 || lat > 90) {
        errors.push('latitude must be a number between -90 and 90');
      }
    }
  }
};

const buildSanitizedBody = (body) => {
  const sanitized = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key))
  );

  if (body.location?.coordinates) {
    sanitized.location = { type: 'Point', coordinates: body.location.coordinates };
  }

  return sanitized;
};

export const validateServiceListingCreateInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  validateCommon(body, errors);

  if (errors.length > 0) {
    return next(ApiError.badRequest('Service listing validation failed', errors));
  }

  req.sanitizedBody = buildSanitizedBody(body);
  next();
};

export const validateServiceListingUpdateInput = (req, res, next) => {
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
    return next(ApiError.badRequest('Service listing validation failed', errors));
  }

  req.sanitizedBody = buildSanitizedBody(body);
  next();
};

export const validateServiceListingIdParam = (req, res, next) => {
  const { serviceListingId } = req.params;

  if (!serviceListingId || typeof serviceListingId !== 'string') {
    return next(ApiError.badRequest('A valid serviceListingId is required'));
  }

  next();
};

export const validateNearbyMarketplaceQuery = (req, res, next) => {
  const { latitude, longitude, radiusKm } = req.query;

  if (latitude === undefined && longitude === undefined) {
    return next();
  }

  const errors = [];
  const lat = Number(latitude);
  const lng = Number(longitude);

  if (Number.isNaN(lat) || lat < -90 || lat > 90) {
    errors.push('A valid latitude between -90 and 90 is required');
  }
  if (Number.isNaN(lng) || lng < -180 || lng > 180) {
    errors.push('A valid longitude between -180 and 180 is required');
  }
  if (radiusKm !== undefined) {
    const radius = Number(radiusKm);
    if (Number.isNaN(radius) || radius <= 0 || radius > 100) {
      errors.push('radiusKm must be a number between 0 and 100');
    }
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Marketplace search validation failed', errors));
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

export const validateAdminServiceListingQuery = (req, res, next) => {
  const { page, limit, category, status, providerId, search } = req.query;
  const errors = [];

  const parsedPage = page !== undefined ? Number(page) : 1;
  const parsedLimit = limit !== undefined ? Number(limit) : DEFAULT_LIMIT;

  if (!Number.isInteger(parsedPage) || parsedPage < 1) {
    errors.push('page must be a positive integer');
  }

  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > MAX_LIMIT) {
    errors.push(`limit must be an integer between 1 and ${MAX_LIMIT}`);
  }

  if (category !== undefined && !SERVICE_CATEGORY_VALUES.includes(category)) {
    errors.push(`category must be one of: ${SERVICE_CATEGORY_VALUES.join(', ')}`);
  }

  if (status !== undefined && !SERVICE_LISTING_STATUS_VALUES.includes(status)) {
    errors.push(`status must be one of: ${SERVICE_LISTING_STATUS_VALUES.join(', ')}`);
  }

  if (search !== undefined && String(search).length > 200) {
    errors.push('search must be 200 characters or fewer');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Service listing query validation failed', errors));
  }

  req.parsedQuery = {
    page: parsedPage,
    limit: parsedLimit,
    category,
    status,
    providerId,
    search: search ? String(search).trim() : undefined,
  };

  next();
};
