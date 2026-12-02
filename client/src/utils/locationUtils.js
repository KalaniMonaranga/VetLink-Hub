export function isValidLatitude(value) {
  const latitude = Number(value);
  return value !== '' && value !== null && value !== undefined && Number.isFinite(latitude) && latitude >= -90 && latitude <= 90;
}

export function isValidLongitude(value) {
  const longitude = Number(value);
  return value !== '' && value !== null && value !== undefined && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180;
}

export function toGeoJsonPoint(latitude, longitude) {
  if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) {
    throw new Error('Invalid latitude or longitude.');
  }

  return {
    type: 'Point',
    coordinates: [Number(longitude), Number(latitude)],
  };
}

export function fromGeoJsonPoint(geoJsonPoint) {
  if (!geoJsonPoint || geoJsonPoint.type !== 'Point' || !Array.isArray(geoJsonPoint.coordinates)) {
    return null;
  }

  const [longitude, latitude] = geoJsonPoint.coordinates;
  if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) {
    return null;
  }

  return { latitude, longitude };
}

export function formatCoordinate(value, precision = 5) {
  const num = Number(value);
  return Number.isFinite(num) ? num.toFixed(precision) : '';
}
