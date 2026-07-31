import {
  uploadMediaAsset,
  deleteMediaAssetById,
  listActiveMediaAssets,
  findActiveMediaAssetOrThrow,
  toSafeMediaAssetList,
} from '../media-assets/mediaAsset.service.js';
import { MediaAsset } from '../media-assets/mediaAsset.model.js';
import { MEDIA_ENTITY_TYPE, MEDIA_PURPOSE, MEDIA_ASSET_STATUS } from '../../shared/constants/mediaAssetConstants.js';

export const listClinicImages = async (clinicMongoId) => {
  const assets = await listActiveMediaAssets({
    entityType: MEDIA_ENTITY_TYPE.CLINIC,
    entityMongoId: clinicMongoId,
  });
  return toSafeMediaAssetList(assets);
};

export const uploadClinicImage = async ({ clinic, userId, file, requestContext }) => {
  const currentCount = await MediaAsset.countDocuments({
    entityType: MEDIA_ENTITY_TYPE.CLINIC,
    entityId: clinic._id,
    status: MEDIA_ASSET_STATUS.ACTIVE,
  });

  const mediaAsset = await uploadMediaAsset({
    file,
    purpose: MEDIA_PURPOSE.CLINIC_IMAGE,
    entityType: MEDIA_ENTITY_TYPE.CLINIC,
    entityMongoId: clinic._id,
    entityBusinessId: clinic.clinicId,
    uploaderUserId: userId,
    ownerUserId: clinic.createdBy,
    isDocument: false,
    actorRequestContext: requestContext,
  });

  mediaAsset.position = currentCount;
  // The first image uploaded for a clinic automatically becomes primary —
  // subsequent uploads must be explicitly promoted via setPrimaryClinicImage.
  if (currentCount === 0) {
    mediaAsset.isPrimary = true;
  }
  await mediaAsset.save();

  return mediaAsset;
};

export const removeClinicImage = async ({ clinicMongoId, mediaAssetId, userId, requestContext }) => {
  const mediaAsset = await findActiveMediaAssetOrThrow({
    mediaAssetId,
    entityType: MEDIA_ENTITY_TYPE.CLINIC,
    entityMongoId: clinicMongoId,
  });

  const wasPrimary = mediaAsset.isPrimary;

  await deleteMediaAssetById({
    mediaAsset,
    actorUserId: userId,
    actorRequestContext: requestContext,
    reason: `Removed clinic image ${mediaAsset.mediaAssetId}`,
  });

  // Promote the earliest remaining image to primary so a clinic with at
  // least one active image always has exactly one primary, atomically
  // enough for this low-contention admin/staff-only action (a findOneAndUpdate
  // race here would only matter under concurrent deletes of the primary
  // image, which is an accepted, extremely rare edge case for this feature).
  if (wasPrimary) {
    const remaining = await listActiveMediaAssets({
      entityType: MEDIA_ENTITY_TYPE.CLINIC,
      entityMongoId: clinicMongoId,
    });
    if (remaining.length > 0) {
      remaining[0].isPrimary = true;
      await remaining[0].save();
    }
  }
};

export const setPrimaryClinicImage = async ({ clinicMongoId, mediaAssetId }) => {
  const target = await findActiveMediaAssetOrThrow({
    mediaAssetId,
    entityType: MEDIA_ENTITY_TYPE.CLINIC,
    entityMongoId: clinicMongoId,
  });

  // Atomic-enough two-step: clear every other primary flag for this clinic
  // first, then set the target — a stray concurrent request could in
  // theory interleave here, but the worst case is transient (briefly zero
  // or briefly two primaries), self-correcting on the next write, and
  // acceptable for a low-frequency admin/staff action.
  await MediaAsset.updateMany(
    { entityType: MEDIA_ENTITY_TYPE.CLINIC, entityId: clinicMongoId, isPrimary: true },
    { $set: { isPrimary: false } }
  );

  target.isPrimary = true;
  await target.save();

  return target;
};
