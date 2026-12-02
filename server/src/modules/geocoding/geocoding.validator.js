import { ApiError } from '../../core/ApiError.js';

const MAX_QUERY_LENGTH = 200;

export const validateAddressSearchQuery = (req, res, next) => {
  const { query } = req.query;

  if (query === undefined || query === null || !String(query).trim()) {
    return next(ApiError.badRequest('A non-empty query parameter is required'));
  }

  if (String(query).trim().length > MAX_QUERY_LENGTH) {
    return next(ApiError.badRequest(`query must be at most ${MAX_QUERY_LENGTH} characters`));
  }

  req.sanitizedQuery = { query: String(query).trim() };
  next();
};

export const validateReverseGeocodeQuery = (req, res, next) => {
  const { latitude, longitude } = req.query;
  const errors = [];

  const lat = Number(latitude);
  const lng = Number(longitude);

  if (latitude === undefined || Number.isNaN(lat) || lat < -90 || lat > 90) {
    errors.push('A valid latitude between -90 and 90 is required');
  }

  if (longitude === undefined || Number.isNaN(lng) || lng < -180 || lng > 180) {
    errors.push('A valid longitude between -180 and 180 is required');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Reverse geocode validation failed', errors));
  }

  req.sanitizedQuery = { latitude: lat, longitude: lng };
  next();
};
