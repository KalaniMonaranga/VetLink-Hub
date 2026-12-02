import { ApiError } from '../../core/ApiError.js';

const isValidLatitude = (value) => typeof value === 'number' && Number.isFinite(value) && value >= -90 && value <= 90;
const isValidLongitude = (value) => typeof value === 'number' && Number.isFinite(value) && value >= -180 && value <= 180;

const validatePoint = (point, label, errors) => {
  if (!point || typeof point !== 'object') {
    errors.push(`${label} is required`);
    return;
  }
  if (!isValidLatitude(point.latitude)) {
    errors.push(`${label}.latitude must be a number between -90 and 90`);
  }
  if (!isValidLongitude(point.longitude)) {
    errors.push(`${label}.longitude must be a number between -180 and 180`);
  }
};

export const validateEmergencyRouteEstimateInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  validatePoint(body.origin, 'origin', errors);
  validatePoint(body.destination, 'destination', errors);

  if (body.averageSpeedKmh !== undefined) {
    const speed = Number(body.averageSpeedKmh);
    if (!Number.isFinite(speed) || speed <= 0) {
      errors.push('averageSpeedKmh must be a number greater than 0');
    }
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Emergency route estimate validation failed', errors));
  }

  next();
};
