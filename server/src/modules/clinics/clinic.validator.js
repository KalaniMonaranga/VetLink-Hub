import { ApiError } from '../../core/ApiError.js';
import { CLINIC_SERVICE_VALUES, SUPPORTED_SPECIES_VALUES } from '../../shared/constants/clinicServices.js';
import {
  CLINIC_OPERATIONAL_STATUS_VALUES,
  CLINIC_CAPACITY_STATUS_VALUES,
  DAY_OF_WEEK_VALUES,
} from '../../shared/constants/clinicStatuses.js';

const PROTECTED_FIELDS = [
  'clinicId',
  'createdBy',
  'verificationStatus',
  'submittedAt',
  'reviewedAt',
  'reviewedBy',
  'rejectionReason',
  'isActive',
  'createdAt',
  'updatedAt',
  '_id',
  '__v',
];

const ALLOWED_WRITE_FIELDS = [
  'name',
  'registrationNumber',
  'managerVeterinarian',
  'phone',
  'email',
  'description',
  'address',
  'location',
  'supportedSpecies',
  'services',
  'openingHours',
  'is24Hours',
  'emergencyAvailable',
  'operationalStatus',
  'capacityStatus',
  'averageResponseMinutes',
];

const validateLocation = (location, errors) => {
  if (location === undefined) return;

  if (location.type && location.type !== 'Point') {
    errors.push('location.type must be "Point"');
  }

  if (location.coordinates !== undefined) {
    const [lng, lat] = location.coordinates;

    if (location.coordinates.length !== 2) {
      errors.push('location.coordinates must contain exactly [longitude, latitude]');
      return;
    }

    if (typeof lng !== 'number' || lng < -180 || lng > 180) {
      errors.push('longitude must be a number between -180 and 180');
    }

    if (typeof lat !== 'number' || lat < -90 || lat > 90) {
      errors.push('latitude must be a number between -90 and 90');
    }
  }
};

const validateOpeningHours = (openingHours, errors) => {
  if (openingHours === undefined) return;
  if (!Array.isArray(openingHours)) {
    errors.push('openingHours must be an array');
    return;
  }

  openingHours.forEach((entry, index) => {
    if (!DAY_OF_WEEK_VALUES.includes(entry.dayOfWeek)) {
      errors.push(`openingHours[${index}].dayOfWeek must be one of: ${DAY_OF_WEEK_VALUES.join(', ')}`);
    }
  });
};

const buildSanitizedBody = (body) => {
  const sanitized = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_WRITE_FIELDS.includes(key))
  );

  if (body.location?.coordinates) {
    sanitized.location = {
      type: 'Point',
      coordinates: body.location.coordinates,
    };
  }

  return sanitized;
};

export const validateClinicCreateInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  if (!body.name || !body.name.trim()) {
    errors.push('name is required');
  }

  if (!body.registrationNumber || !body.registrationNumber.trim()) {
    errors.push('registrationNumber is required');
  }

  if (body.supportedSpecies !== undefined) {
    const invalid = body.supportedSpecies.filter((s) => !SUPPORTED_SPECIES_VALUES.includes(s));
    if (invalid.length > 0) errors.push(`Invalid supportedSpecies values: ${invalid.join(', ')}`);
  }

  if (body.services !== undefined) {
    const invalid = body.services.filter((s) => !CLINIC_SERVICE_VALUES.includes(s));
    if (invalid.length > 0) errors.push(`Invalid services values: ${invalid.join(', ')}`);
  }

  validateLocation(body.location, errors);
  validateOpeningHours(body.openingHours, errors);

  if (errors.length > 0) {
    return next(ApiError.badRequest('Clinic validation failed', errors));
  }

  req.sanitizedBody = buildSanitizedBody(body);
  next();
};

export const validateClinicUpdateInput = (req, res, next) => {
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

  if (body.supportedSpecies !== undefined) {
    const invalid = body.supportedSpecies.filter((s) => !SUPPORTED_SPECIES_VALUES.includes(s));
    if (invalid.length > 0) errors.push(`Invalid supportedSpecies values: ${invalid.join(', ')}`);
  }

  if (body.services !== undefined) {
    const invalid = body.services.filter((s) => !CLINIC_SERVICE_VALUES.includes(s));
    if (invalid.length > 0) errors.push(`Invalid services values: ${invalid.join(', ')}`);
  }

  if (body.operationalStatus !== undefined && !CLINIC_OPERATIONAL_STATUS_VALUES.includes(body.operationalStatus)) {
    errors.push(`operationalStatus must be one of: ${CLINIC_OPERATIONAL_STATUS_VALUES.join(', ')}`);
  }

  if (body.capacityStatus !== undefined && !CLINIC_CAPACITY_STATUS_VALUES.includes(body.capacityStatus)) {
    errors.push(`capacityStatus must be one of: ${CLINIC_CAPACITY_STATUS_VALUES.join(', ')}`);
  }

  validateLocation(body.location, errors);
  validateOpeningHours(body.openingHours, errors);

  if (errors.length > 0) {
    return next(ApiError.badRequest('Clinic validation failed', errors));
  }

  req.sanitizedBody = buildSanitizedBody(body);
  next();
};

export const validateClinicIdParam = (req, res, next) => {
  const { clinicId } = req.params;

  if (!clinicId || typeof clinicId !== 'string') {
    return next(ApiError.badRequest('A valid clinicId is required'));
  }

  next();
};

export const validateRejectInput = (req, res, next) => {
  const { rejectionReason } = req.body || {};

  if (!rejectionReason || !rejectionReason.trim()) {
    return next(ApiError.badRequest('A rejectionReason is required'));
  }

  next();
};

export const validateNearbySearchQuery = (req, res, next) => {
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
    return next(ApiError.badRequest('Nearby search validation failed', errors));
  }

  next();
};
