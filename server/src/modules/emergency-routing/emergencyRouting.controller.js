import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { estimateEmergencyRoute } from './emergencyRouting.service.js';

export const estimate = asyncHandler(async (req, res) => {
  const { origin, destination, averageSpeedKmh } = req.body;

  const data = estimateEmergencyRoute({
    origin: { latitude: Number(origin.latitude), longitude: Number(origin.longitude) },
    destination: { latitude: Number(destination.latitude), longitude: Number(destination.longitude) },
    averageSpeedKmh: averageSpeedKmh !== undefined ? Number(averageSpeedKmh) : undefined,
  });

  new ApiResponse(200, data, 'Emergency travel estimate calculated').send(res);
});
