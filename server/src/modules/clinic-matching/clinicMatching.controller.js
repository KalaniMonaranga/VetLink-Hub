import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { findMatchingClinics, MATCHING_ENGINE_VERSION, MATCHING_DISCLAIMER } from './clinicMatching.service.js';

export const preview = asyncHandler(async (req, res) => {
  const { latitude, longitude, radiusKm, species, service } = req.query;

  const matches = await findMatchingClinics({
    latitude: Number(latitude),
    longitude: Number(longitude),
    radiusKm: radiusKm ? Number(radiusKm) : 25,
    species,
    service,
    isEmergency: false,
  });

  new ApiResponse(
    200,
    { matchingVersion: MATCHING_ENGINE_VERSION, matches, disclaimer: MATCHING_DISCLAIMER },
    'Clinic matches retrieved'
  ).send(res);
});
