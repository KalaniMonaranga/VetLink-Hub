import { ApiError } from '../../core/ApiError.js';
import {
  uploadMediaAsset,
  deleteMediaAssetById,
  listActiveMediaAssets,
  findActiveMediaAssetOrThrow,
  issueSignedAccessUrl,
  toSafeMediaAssetList,
} from './mediaAsset.service.js';
import { VERIFICATION_STATUS } from '../../shared/constants/verificationStatuses.js';

/**
 * Shared owner-side verification-document flow used identically by
 * veterinarians and providers — only the entityType/purpose and the
 * profile-lookup function differ between the two callers.
 */
export const listMyVerificationDocuments = async ({ entityType, entityMongoId }) => {
  const assets = await listActiveMediaAssets({ entityType, entityMongoId });
  return toSafeMediaAssetList(assets);
};

export const uploadMyVerificationDocument = async ({
  entityType,
  purpose,
  profile,
  entityBusinessIdField,
  userId,
  file,
  requestContext,
}) => {
  const entityBusinessId = profile[entityBusinessIdField];
  const mediaAsset = await uploadMediaAsset({
    file,
    purpose,
    entityType,
    entityMongoId: profile._id,
    entityBusinessId,
    uploaderUserId: userId,
    ownerUserId: userId,
    isDocument: true,
    actorRequestContext: requestContext,
  });
  return mediaAsset;
};

// Verification review is a business process the applicant must not be able
// to sabotage mid-review by deleting evidence out from under the admin —
// once an admin decision has been made (approved/rejected) the documents
// become historical record and may still be removed, but while pending the
// applicant already submitted them for review, deletion remains allowed
// (an applicant may still want to replace a bad scan before a decision is
// made) — the one thing genuinely blocked is deleting the *last* remaining
// document while the profile has already been submitted for review, since
// that would leave reviewers with nothing to evaluate.
export const removeMyVerificationDocument = async ({
  entityType,
  entityMongoId,
  mediaAssetId,
  profile,
  userId,
  requestContext,
}) => {
  const mediaAsset = await findActiveMediaAssetOrThrow({ mediaAssetId, entityType, entityMongoId });

  if (profile.submittedAt && profile.verificationStatus === VERIFICATION_STATUS.PENDING) {
    const activeCount = await listActiveMediaAssets({ entityType, entityMongoId });
    if (activeCount.length <= 1) {
      throw ApiError.badRequest(
        'At least one verification document must remain while your profile is pending review'
      );
    }
  }

  await deleteMediaAssetById({
    mediaAsset,
    actorUserId: userId,
    actorRequestContext: requestContext,
    reason: `Removed verification document ${mediaAsset.mediaAssetId}`,
  });
};

export const getMySignedDocumentUrl = async ({ entityType, entityMongoId, mediaAssetId, userId, requestContext }) => {
  const mediaAsset = await findActiveMediaAssetOrThrow({ mediaAssetId, entityType, entityMongoId });
  return issueSignedAccessUrl({ mediaAsset, actorUserId: userId, actorRequestContext: requestContext });
};

/**
 * Admin-side reads. Admins may list and access signed URLs for any
 * profile's documents (their role check happens at the route layer);
 * ownership scoping here is purely "documents belonging to this specific
 * veterinarian/provider profile", matching the existing admin verification
 * detail-view pattern.
 */
export const listVerificationDocumentsForAdmin = async ({ entityType, entityMongoId }) => {
  const assets = await listActiveMediaAssets({ entityType, entityMongoId });
  return toSafeMediaAssetList(assets);
};

export const getSignedDocumentUrlForAdmin = async ({
  entityType,
  entityMongoId,
  mediaAssetId,
  adminUserId,
  requestContext,
}) => {
  const mediaAsset = await findActiveMediaAssetOrThrow({ mediaAssetId, entityType, entityMongoId });
  return issueSignedAccessUrl({ mediaAsset, actorUserId: adminUserId, actorRequestContext: requestContext });
};
