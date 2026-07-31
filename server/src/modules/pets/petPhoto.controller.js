import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { ApiError } from '../../core/ApiError.js';
import { uploadPetPhoto, removePetPhoto } from './petPhoto.service.js';
import { buildRequestContext } from '../media-assets/mediaAsset.service.js';

export const uploadPhoto = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw ApiError.badRequest('No file was uploaded');
  }

  const { pet, mediaAsset } = await uploadPetPhoto({
    petId: req.params.petId,
    ownerId: req.user.id,
    file: req.file,
    requestContext: buildRequestContext(req),
  });

  new ApiResponse(
    200,
    { pet: { petId: pet.petId, photo: pet.photo }, mediaAsset: { mediaAssetId: mediaAsset.mediaAssetId } },
    'Pet photo uploaded successfully'
  ).send(res);
});

export const removePhoto = asyncHandler(async (req, res) => {
  const pet = await removePetPhoto({
    petId: req.params.petId,
    ownerId: req.user.id,
    requestContext: buildRequestContext(req),
  });

  new ApiResponse(200, { pet: { petId: pet.petId, photo: pet.photo } }, 'Pet photo removed successfully').send(res);
});
