import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import {
  grantVeterinarianAccess,
  listAccessGrantsForPet,
  revokeAccessGrant,
} from './petAccessGrant.service.js';

export const grantAccess = asyncHandler(async (req, res) => {
  const grant = await grantVeterinarianAccess(req.user.id, req.params.petId, req.body);

  new ApiResponse(201, { accessGrant: grant }, 'Veterinarian access granted').send(res);
});

export const listAccess = asyncHandler(async (req, res) => {
  const grants = await listAccessGrantsForPet(req.user.id, req.params.petId);

  new ApiResponse(200, { accessGrants: grants }, 'Access grants retrieved').send(res);
});

export const revokeAccess = asyncHandler(async (req, res) => {
  const grant = await revokeAccessGrant(req.user.id, req.params.petId, req.params.accessGrantId);

  new ApiResponse(200, { accessGrant: grant }, 'Veterinarian access revoked').send(res);
});
