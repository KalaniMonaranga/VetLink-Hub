import { EMERGENCY_AVERAGE_SPEED_KMH } from '../config/env';

export function calculateHaversineDistanceKm(startLatitude, startLongitude, endLatitude, endLongitude) {
  const earthRadiusKm = 6371;
  const toRadians = (value) => (value * Math.PI) / 180;

  const latitudeDifference = toRadians(endLatitude - startLatitude);
  const longitudeDifference = toRadians(endLongitude - startLongitude);

  const startLatitudeRadians = toRadians(startLatitude);
  const endLatitudeRadians = toRadians(endLatitude);

  const a =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(startLatitudeRadians) * Math.cos(endLatitudeRadians) * Math.sin(longitudeDifference / 2) ** 2;

  const centralAngle = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadiusKm * centralAngle;
}

export function calculateEstimatedTravelMinutes(distanceKm, averageSpeedKmh = EMERGENCY_AVERAGE_SPEED_KMH) {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    throw new Error('A valid distance is required.');
  }
  if (!Number.isFinite(averageSpeedKmh) || averageSpeedKmh <= 0) {
    throw new Error('A valid average speed is required.');
  }
  if (distanceKm === 0) {
    return 0;
  }

  return Math.max(1, Math.round((distanceKm / averageSpeedKmh) * 60));
}

export const EMERGENCY_ROUTE_DISCLAIMER =
  'This is an estimated direct-distance result. Actual road distance, traffic conditions and travel time may vary. Contact the clinic before travelling when possible.';
