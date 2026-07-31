import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { getOrCreateOwnerProfile, updateOwnerProfile } from './owner.service.js';

export const getMyOwnerProfile = asyncHandler(async (req, res) => {
  const owner = await getOrCreateOwnerProfile(req.user.id);

  new ApiResponse(200, { owner }, 'Owner profile retrieved').send(res);
});

export const updateMyOwnerProfile = asyncHandler(async (req, res) => {
  const owner = await updateOwnerProfile(req.user.id, req.sanitizedBody);

  new ApiResponse(200, { owner }, 'Owner profile updated').send(res);
});
