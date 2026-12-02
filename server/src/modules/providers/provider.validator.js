import { ApiError } from '../../core/ApiError.js';
import { LOCATION_VISIBILITY_VALUES } from './provider.model.js';

const PROVIDER_TYPE_VALUES = [
  'adoption_center',
  'caretaker',
  'daycare',
  'boarding',
  'grooming',
  'trainer',
  'transport',
  'pet_store',
];

const PROTECTED_FIELDS = [
  'providerId',
  'user',
  'verificationStatus',
  'reviewedBy',
  'reviewedAt',
  'submittedAt',
  'rejectionReason',
  '_id',
  '__v',
  'createdAt',
  'updatedAt',
];

const ALLOWED_ADDRESS_FIELDS = [
  'addressLine1',
  'addressLine2',
  'city',
  'district',
  'postalCode',
  'country',
];

const ALLOWED_UPDATE_FIELDS = [
  'businessName',
  'providerType',
  'registrationNumber',
  'description',
  'phone',
  'address',
  'location',
  'locationVisibility',
];

const validateLocation = (location, errors) => {
  if (location === undefined) return;

  if (location.type && location.type !== 'Point') {
    errors.push('location.type must be "Point"');
  }

  if (location.coordinates !== undefined) {
    if (!Array.isArray(location.coordinates) || location.coordinates.length !== 2) {
      errors.push('location.coordinates must contain exactly [longitude, latitude]');
      return;
    }

    const [lng, lat] = location.coordinates;

    if (typeof lng !== 'number' || lng < -180 || lng > 180) {
      errors.push('longitude must be a number between -180 and 180');
    }

    if (typeof lat !== 'number' || lat < -90 || lat > 90) {
      errors.push('latitude must be a number between -90 and 90');
    }
  }
};

export const validateProviderUpdateInput = (req, res, next) => {
  const body = req.body || {};

  const attemptedProtectedFields = PROTECTED_FIELDS.filter((field) => field in body);
  if (attemptedProtectedFields.length > 0) {
    return next(
      ApiError.forbidden(
        `The following fields cannot be modified: ${attemptedProtectedFields.join(', ')}`
      )
    );
  }

  const errors = [];
  const { providerType, address, location, locationVisibility } = body;

  if (providerType !== undefined && !PROVIDER_TYPE_VALUES.includes(providerType)) {
    errors.push(`Provider type must be one of: ${PROVIDER_TYPE_VALUES.join(', ')}`);
  }

  if (locationVisibility !== undefined && !LOCATION_VISIBILITY_VALUES.includes(locationVisibility)) {
    errors.push(`locationVisibility must be one of: ${LOCATION_VISIBILITY_VALUES.join(', ')}`);
  }

  validateLocation(location, errors);

  if (errors.length > 0) {
    return next(ApiError.badRequest('Provider profile validation failed', errors));
  }

  const sanitized = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_UPDATE_FIELDS.includes(key))
  );

  if (address !== undefined) {
    sanitized.address = Object.fromEntries(
      Object.entries(address || {}).filter(([key]) => ALLOWED_ADDRESS_FIELDS.includes(key))
    );
  }

  if (location?.coordinates) {
    sanitized.location = {
      type: 'Point',
      coordinates: location.coordinates,
    };
  }

  req.sanitizedBody = sanitized;
  next();
};

export const validateNearbyProviderQuery = (req, res, next) => {
  const { latitude, longitude, radiusKm } = req.query;
  const errors = [];

  const lat = Number(latitude);
  const lng = Number(longitude);

  if (latitude === undefined || Number.isNaN(lat) || lat < -90 || lat > 90) {
    errors.push('A valid latitude between -90 and 90 is required');
  }

  if (longitude === undefined || Number.isNaN(lng) || lng < -180 || lng > 180) {
    errors.push('A valid longitude between -180 and 180 is required');
  }

  if (radiusKm !== undefined) {
    const radius = Number(radiusKm);
    if (Number.isNaN(radius) || radius <= 0 || radius > 100) {
      errors.push('radiusKm must be a number between 0 and 100');
    }
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Nearby provider search validation failed', errors));
  }

  next();
};
