import { Pet } from './pet.model.js';
import { ApiError } from '../../core/ApiError.js';
import {
  uploadMediaAsset,
  retireMediaAsset,
  findActiveMediaAssetOrThrow,
  deleteMediaAssetById,
} from '../media-assets/mediaAsset.service.js';
import { MEDIA_ENTITY_TYPE, MEDIA_PURPOSE } from '../../shared/constants/mediaAssetConstants.js';

const findOwnedActivePet = async (petId, ownerId) => {
  const pet = await Pet.findOne({ petId, owner: ownerId, isActive: true });
  if (!pet) {
    throw ApiError.notFound('Pet not found');
  }
  return pet;
};

/**
 * Uploads (or replaces) the pet's single active profile photo.
 *
 * Replacement sequence (per spec): validate + upload the new file first,
 * then update the Pet's photo reference, and only once that succeeds mark
 * the previous MediaAsset replaced and attempt its Cloudinary deletion. If
 * the new upload throws at any point, the existing photo is untouched.
 */
export const uploadPetPhoto = async ({ petId, ownerId, file, requestContext }) => {
  const pet = await findOwnedActivePet(petId, ownerId);
  const previousMediaAssetId = pet.photo?.mediaAssetId;

  let previousMongoId;
  if (previousMediaAssetId) {
    const previous = await findActiveMediaAssetOrThrow({
      mediaAssetId: previousMediaAssetId,
      entityType: MEDIA_ENTITY_TYPE.PET,
      entityMongoId: pet._id,
    });
    previousMongoId = previous._id;
  }

  const mediaAsset = await uploadMediaAsset({
    file,
    purpose: MEDIA_PURPOSE.PET_PROFILE_PHOTO,
    entityType: MEDIA_ENTITY_TYPE.PET,
    entityMongoId: pet._id,
    entityBusinessId: pet.petId,
    uploaderUserId: ownerId,
    ownerUserId: ownerId,
    isDocument: false,
    actorRequestContext: requestContext,
    excludeMediaAssetMongoId: previousMongoId,
  });

  pet.photo = {
    url: mediaAsset.secureUrl,
    publicId: mediaAsset.cloudinaryPublicId,
    mediaAssetId: mediaAsset.mediaAssetId,
  };
  await pet.save();

  if (previousMongoId) {
    const previousAsset = await findActiveMediaAssetOrThrow({
      mediaAssetId: previousMediaAssetId,
      entityType: MEDIA_ENTITY_TYPE.PET,
      entityMongoId: pet._id,
    });
    await retireMediaAsset(previousAsset);
  }

  return { pet, mediaAsset };
};

export const removePetPhoto = async ({ petId, ownerId, requestContext }) => {
  const pet = await findOwnedActivePet(petId, ownerId);

  if (!pet.photo?.mediaAssetId) {
    throw ApiError.notFound('This pet does not have a photo to remove');
  }

  const mediaAsset = await findActiveMediaAssetOrThrow({
    mediaAssetId: pet.photo.mediaAssetId,
    entityType: MEDIA_ENTITY_TYPE.PET,
    entityMongoId: pet._id,
  });

  pet.photo = { url: undefined, publicId: undefined, mediaAssetId: undefined };
  await pet.save();

  await deleteMediaAssetById({
    mediaAsset,
    actorUserId: ownerId,
    actorRequestContext: requestContext,
    reason: `Removed profile photo for pet ${pet.petId}`,
  });

  return pet;
};
