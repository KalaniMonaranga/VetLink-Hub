import { MediaAsset } from './mediaAsset.model.js';
import { ApiError } from '../../core/ApiError.js';
import { logger } from '../../config/logger.js';
import { writeAuditLog } from '../../shared/helpers/writeAuditLog.js';
import { validateUploadBuffer, sanitizeFilename } from '../../shared/helpers/fileValidation.js';
import { buildMediaFolder, generateMediaPublicId } from '../../shared/helpers/mediaFolderPath.js';
import {
  uploadImageStream,
  uploadAuthenticatedDocumentStream,
  deleteCloudinaryAsset,
  generateAuthenticatedAssetUrl,
} from '../../config/cloudinary.js';
import {
  MEDIA_ASSET_STATUS,
  MEDIA_PURPOSE_MAX_ACTIVE,
  MEDIA_RESOURCE_TYPE,
  MEDIA_DELIVERY_TYPE,
} from '../../shared/constants/mediaAssetConstants.js';

const IMAGE_PURPOSES = new Set([
  'pet_profile_photo',
  'clinic_image',
  'adoption_listing_image',
]);

const isImagePurpose = (purpose) => IMAGE_PURPOSES.has(purpose);

export const buildRequestContext = (req) => ({
  requestId: req.requestId,
  method: req.method,
  route: req.originalUrl,
  ipAddress: req.ip,
  userAgent: req.headers['user-agent'],
});

const toSafeMediaAsset = (asset) => ({
  mediaAssetId: asset.mediaAssetId,
  entityType: asset.entityType,
  entityBusinessId: asset.entityBusinessId,
  purpose: asset.purpose,
  resourceType: asset.resourceType,
  deliveryType: asset.deliveryType,
  format: asset.format,
  originalFilename: asset.originalFilename,
  safeFilename: asset.safeFilename,
  bytes: asset.bytes,
  width: asset.width,
  height: asset.height,
  // secureUrl is intentionally omitted for authenticated-delivery assets —
  // it is never populated for those in the first place (see cloudinary.js).
  secureUrl: asset.secureUrl,
  position: asset.position,
  isPrimary: asset.isPrimary,
  status: asset.status,
  createdAt: asset.createdAt,
});

export const toSafeMediaAssetList = (assets) => assets.map(toSafeMediaAsset);

/**
 * Uploads a new file for the given entity/purpose, validates it (magic
 * bytes + size), enforces the per-purpose active-count ceiling, uploads to
 * Cloudinary, and persists a MediaAsset. If the database write fails after
 * a successful Cloudinary upload, the newly created Cloudinary asset is
 * deleted so no orphan remains and no MediaAsset row is left behind.
 */
export const uploadMediaAsset = async ({
  file,
  purpose,
  entityType,
  entityMongoId,
  entityBusinessId,
  uploaderUserId,
  ownerUserId,
  isDocument,
  actorRequestContext,
  // Used only by single-active-asset replace flows (e.g. pet profile
  // photo): the asset being replaced is still ACTIVE at the time this runs,
  // so it must be excluded from the ceiling count or every replacement
  // would be rejected as "already at the limit".
  excludeMediaAssetMongoId,
}) => {
  const kind = isDocument ? 'document' : 'image';
  await validateUploadBuffer(file, { kind });

  const countFilter = {
    entityType,
    entityId: entityMongoId,
    purpose,
    status: MEDIA_ASSET_STATUS.ACTIVE,
  };
  if (excludeMediaAssetMongoId) {
    countFilter._id = { $ne: excludeMediaAssetMongoId };
  }
  const activeCount = await MediaAsset.countDocuments(countFilter);
  const maxActive = MEDIA_PURPOSE_MAX_ACTIVE[purpose] ?? 1;
  if (activeCount >= maxActive) {
    throw ApiError.badRequest(`Maximum of ${maxActive} active item(s) allowed for this purpose`);
  }

  const folder = buildMediaFolder(entityType, entityBusinessId, {
    subfolder: isDocument ? 'verification' : undefined,
  });
  const publicId = generateMediaPublicId(isDocument ? 'doc' : 'img');
  const safeFilename = sanitizeFilename(file.originalname);

  let uploadResult;
  try {
    uploadResult = isImagePurpose(purpose)
      ? await uploadImageStream(file.buffer, { publicId, folder })
      : await uploadAuthenticatedDocumentStream(file.buffer, {
          publicId,
          folder,
          resourceType: kind === 'document' && file.mimetype === 'application/pdf' ? MEDIA_RESOURCE_TYPE.RAW : MEDIA_RESOURCE_TYPE.IMAGE,
        });
  } catch (error) {
    throw error instanceof ApiError ? error : ApiError.internal('Upload failed');
  }

  let mediaAsset;
  try {
    mediaAsset = await MediaAsset.create({
      uploadedBy: uploaderUserId,
      ownerUser: ownerUserId,
      entityType,
      entityId: entityMongoId,
      entityBusinessId,
      purpose,
      cloudinaryPublicId: uploadResult.publicId,
      cloudinaryAssetId: uploadResult.assetId,
      resourceType: uploadResult.resourceType,
      deliveryType: isImagePurpose(purpose) ? MEDIA_DELIVERY_TYPE.UPLOAD : MEDIA_DELIVERY_TYPE.AUTHENTICATED,
      format: uploadResult.format,
      originalFilename: file.originalname,
      safeFilename,
      bytes: uploadResult.bytes,
      width: uploadResult.width,
      height: uploadResult.height,
      secureUrl: uploadResult.secureUrl,
      folder: uploadResult.folder,
      status: MEDIA_ASSET_STATUS.ACTIVE,
    });
  } catch (error) {
    const cleanup = await deleteCloudinaryAsset(uploadResult.publicId, {
      resourceType: uploadResult.resourceType,
      deliveryType: isImagePurpose(purpose) ? MEDIA_DELIVERY_TYPE.UPLOAD : MEDIA_DELIVERY_TYPE.AUTHENTICATED,
    });
    logger.error('MediaAsset persistence failed after Cloudinary upload; rolled back', {
      publicId: uploadResult.publicId,
      requestId: actorRequestContext?.requestId,
      cleanupSucceeded: cleanup.succeeded,
      message: error.message,
    });
    throw ApiError.internal('Upload could not be completed. Please try again.');
  }

  await writeAuditLog({
    actor: uploaderUserId,
    action: 'upload',
    entityType: 'media_asset',
    entityId: mediaAsset.mediaAssetId,
    entityMongoId: mediaAsset._id,
    description: `Uploaded ${purpose} for ${entityType} ${entityBusinessId}`,
    metadata: { purpose, entityType, entityBusinessId, bytes: uploadResult.bytes, format: uploadResult.format },
    requestContext: actorRequestContext,
    result: 'success',
  });

  return mediaAsset;
};

/**
 * Marks the previous active asset (if any) for the same entity+purpose as
 * replaced, then attempts to delete it from Cloudinary. If that deletion
 * fails, the old asset is marked pending_deletion rather than left
 * ambiguous — the user-facing replace operation has already succeeded by
 * this point regardless of the outcome here.
 */
export const retireMediaAsset = async (mediaAsset, { markAs = MEDIA_ASSET_STATUS.REPLACED } = {}) => {
  mediaAsset.status = markAs;
  mediaAsset.deletedAt = new Date();
  await mediaAsset.save();

  const cleanup = await deleteCloudinaryAsset(mediaAsset.cloudinaryPublicId, {
    resourceType: mediaAsset.resourceType,
    deliveryType: mediaAsset.deliveryType,
  });

  if (!cleanup.succeeded) {
    mediaAsset.deletionStatus = 'pending_deletion';
    mediaAsset.status = MEDIA_ASSET_STATUS.PENDING_DELETION;
    await mediaAsset.save();
  } else {
    mediaAsset.deletionStatus = 'deleted';
    await mediaAsset.save();
  }

  return mediaAsset;
};

export const deleteMediaAssetById = async ({ mediaAsset, actorUserId, actorRequestContext, reason }) => {
  await retireMediaAsset(mediaAsset, { markAs: MEDIA_ASSET_STATUS.DELETED });

  await writeAuditLog({
    actor: actorUserId,
    action: 'delete',
    entityType: 'media_asset',
    entityId: mediaAsset.mediaAssetId,
    entityMongoId: mediaAsset._id,
    description: reason || `Deleted media asset ${mediaAsset.mediaAssetId}`,
    metadata: { purpose: mediaAsset.purpose, entityType: mediaAsset.entityType },
    requestContext: actorRequestContext,
    result: 'success',
  });
};

export const listActiveMediaAssets = async ({ entityType, entityMongoId, purpose }) => {
  const filter = {
    entityType,
    entityId: entityMongoId,
    status: MEDIA_ASSET_STATUS.ACTIVE,
  };
  if (purpose) {
    filter.purpose = purpose;
  }
  return MediaAsset.find(filter).sort({ position: 1, createdAt: 1 });
};

export const findActiveMediaAssetOrThrow = async ({ mediaAssetId, entityType, entityMongoId }) => {
  const asset = await MediaAsset.findOne({
    mediaAssetId,
    entityType,
    entityId: entityMongoId,
    status: MEDIA_ASSET_STATUS.ACTIVE,
  });
  if (!asset) {
    throw ApiError.notFound('Media asset not found');
  }
  return asset;
};

/**
 * Issues a short-lived signed URL for an authenticated/private asset and
 * records the access in the audit log, per the requirement that
 * verification-document access must be auditable.
 */
export const issueSignedAccessUrl = async ({ mediaAsset, actorUserId, actorRequestContext }) => {
  const { url, expiresAt } = generateAuthenticatedAssetUrl(mediaAsset.cloudinaryPublicId, {
    resourceType: mediaAsset.resourceType,
    format: mediaAsset.format,
    forceDownload: true,
  });

  await writeAuditLog({
    actor: actorUserId,
    action: 'access',
    entityType: 'media_asset',
    entityId: mediaAsset.mediaAssetId,
    entityMongoId: mediaAsset._id,
    description: `Accessed signed URL for ${mediaAsset.purpose} ${mediaAsset.mediaAssetId}`,
    metadata: { purpose: mediaAsset.purpose },
    requestContext: actorRequestContext,
    result: 'success',
  });

  return { url, expiresAt };
};
