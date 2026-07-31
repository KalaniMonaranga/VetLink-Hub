import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { ApiError } from '../../core/ApiError.js';
import { runConflictDetection, findAccessiblePetForConflictCheck } from './conflictDetector.service.js';
import { findValidAccessGrant } from '../pet-access/petAccessGrant.service.js';

export const checkConflicts = asyncHandler(async (req, res) => {
  const pet = await findAccessiblePetForConflictCheck(req.params.petId);

  if (!pet) {
    throw ApiError.notFound('Pet not found');
  }

  const grant = await findValidAccessGrant(pet._id, req.user.id);
  if (!grant) {
    throw ApiError.forbidden('You do not have an active access grant for this pet');
  }

  const items = req.body?.items || [];

  if (items.length === 0) {
    throw ApiError.badRequest('At least one medication item is required to check conflicts');
  }

  const result = await runConflictDetection({
    pet,
    ownerId: pet.owner,
    veterinarianId: req.user.id,
    items,
  });

  new ApiResponse(200, result, 'Conflict check completed').send(res);
});
