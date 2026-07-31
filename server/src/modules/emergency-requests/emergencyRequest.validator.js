import { ApiError } from '../../core/ApiError.js';
import { OWNER_REPORTED_URGENCY_VALUES } from '../../shared/constants/emergencyRequestStatuses.js';
import { CLINIC_SERVICE_VALUES } from '../../shared/constants/clinicServices.js';

const PROTECTED_FIELDS = [
  'emergencyRequestId',
  'owner',
  'pet',
  'petSnapshot',
  'status',
  'matchingVersion',
  'matchedClinics',
  'selectedClinic',
  'selectedAt',
  'acceptedAt',
  'acceptedBy',
  'completedAt',
  'cancelledAt',
  'createdAt',
  'updatedAt',
  '_id',
  '__v',
];

export const validateEmergencyRequestCreateInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  const attempted = PROTECTED_FIELDS.filter((field) => field in body);
  if (attempted.length > 0) {
    return next(
      ApiError.forbidden(`The following fields cannot be set directly: ${attempted.join(', ')}`)
    );
  }

  const { latitude, longitude, ownerReportedUrgency, requestedService, radiusKm } = body;

  const lat = Number(latitude);
  const lng = Number(longitude);

  if (latitude === undefined || Number.isNaN(lat) || lat < -90 || lat > 90) {
    errors.push('A valid latitude between -90 and 90 is required');
  }

  if (longitude === undefined || Number.isNaN(lng) || lng < -180 || lng > 180) {
    errors.push('A valid longitude between -180 and 180 is required');
  }

  if (!ownerReportedUrgency || !OWNER_REPORTED_URGENCY_VALUES.includes(ownerReportedUrgency)) {
    errors.push(`ownerReportedUrgency must be one of: ${OWNER_REPORTED_URGENCY_VALUES.join(', ')}`);
  }

  if (requestedService !== undefined && !CLINIC_SERVICE_VALUES.includes(requestedService)) {
    errors.push(`requestedService must be one of: ${CLINIC_SERVICE_VALUES.join(', ')}`);
  }

  if (radiusKm !== undefined) {
    const radius = Number(radiusKm);
    if (Number.isNaN(radius) || radius <= 0 || radius > 100) {
      errors.push('radiusKm must be a number between 0 and 100');
    }
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Emergency request validation failed', errors));
  }

  req.sanitizedBody = {
    latitude: lat,
    longitude: lng,
    addressText: body.addressText,
    requestedService: requestedService || 'emergency_care',
    ownerReportedUrgency,
    description: body.description,
    symptoms: Array.isArray(body.symptoms) ? body.symptoms : [],
    radiusKm: radiusKm ? Number(radiusKm) : 25,
  };

  next();
};

export const validateSelectClinicInput = (req, res, next) => {
  const { clinicId } = req.body || {};

  if (!clinicId || typeof clinicId !== 'string') {
    return next(ApiError.badRequest('A valid clinicId is required'));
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

export const validateEmergencyRequestIdParam = (req, res, next) => {
  const { emergencyRequestId } = req.params;

  if (!emergencyRequestId || typeof emergencyRequestId !== 'string') {
    return next(ApiError.badRequest('A valid emergencyRequestId is required'));
  }

  next();
};
