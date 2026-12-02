import { haversineDistanceKm } from '../clinics/clinic.service.js';
import { env } from '../../config/environment.js';

export const EMERGENCY_ROUTE_DISCLAIMER =
  'This is an estimated direct-distance result. Actual road distance, traffic conditions and travel time may vary.';

export const calculateEstimatedTravelMinutes = (distanceKm, averageSpeedKmh) => {
  if (distanceKm === 0) return 0;
  const minutes = Math.round((distanceKm / averageSpeedKmh) * 60);
  return Math.max(1, minutes);
};

export const estimateEmergencyRoute = ({ origin, destination, averageSpeedKmh }) => {
  const speed = averageSpeedKmh || env.emergencyAverageSpeedKmh;

  const distanceKm = Math.round(
    haversineDistanceKm(origin.latitude, origin.longitude, destination.latitude, destination.longitude) * 100
  ) / 100;

  const estimatedTravelMinutes = calculateEstimatedTravelMinutes(distanceKm, speed);

  return {
    distanceKm,
    estimatedTravelMinutes,
    averageSpeedKmh: speed,
    calculationType: 'direct_distance_estimate',
    disclaimer: EMERGENCY_ROUTE_DISCLAIMER,
  };
};
