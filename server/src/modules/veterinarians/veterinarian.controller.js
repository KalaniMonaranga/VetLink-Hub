import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import {
  getOrCreateVeterinarianProfile,
  updateVeterinarianProfile,
  submitVeterinarianProfile,
} from './veterinarian.service.js';

export const getMyVeterinarianProfile = asyncHandler(async (req, res) => {
  const veterinarian = await getOrCreateVeterinarianProfile(req.user.id);

  new ApiResponse(200, { veterinarian }, 'Veterinarian profile retrieved').send(res);
});

export const updateMyVeterinarianProfile = asyncHandler(async (req, res) => {
  const veterinarian = await updateVeterinarianProfile(req.user.id, req.sanitizedBody);

  new ApiResponse(200, { veterinarian }, 'Veterinarian profile updated').send(res);
});

export const submitMyVeterinarianProfile = asyncHandler(async (req, res) => {
  const veterinarian = await submitVeterinarianProfile(req.user.id);

  new ApiResponse(200, { veterinarian }, 'Veterinarian profile submitted for review').send(
    res
  );
});
