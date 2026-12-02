import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import {
  getOrCreateProviderProfile,
  updateProviderProfile,
  submitProviderProfile,
  searchNearbyProviders,
  getPublicProviderById,
} from './provider.service.js';

export const getMyProviderProfile = asyncHandler(async (req, res) => {
  const provider = await getOrCreateProviderProfile(req.user.id);

  new ApiResponse(200, { provider }, 'Provider profile retrieved').send(res);
});

export const updateMyProviderProfile = asyncHandler(async (req, res) => {
  const provider = await updateProviderProfile(req.user.id, req.sanitizedBody);

  new ApiResponse(200, { provider }, 'Provider profile updated').send(res);
});

export const submitMyProviderProfile = asyncHandler(async (req, res) => {
  const provider = await submitProviderProfile(req.user.id);

  new ApiResponse(200, { provider }, 'Provider profile submitted for review').send(res);
});

export const nearby = asyncHandler(async (req, res) => {
  const providers = await searchNearbyProviders(req.query);

  new ApiResponse(200, { providers }, 'Nearby service providers retrieved').send(res);
});

export const getPublicById = asyncHandler(async (req, res) => {
  const provider = await getPublicProviderById(req.params.providerId);

  new ApiResponse(200, { provider }, 'Provider profile retrieved').send(res);
});
