import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { ApiError } from '../../core/ApiError.js';
import { getOrCreateVeterinarianProfile } from './veterinarian.service.js';
import {
  listMyVerificationDocuments,
  uploadMyVerificationDocument,
  removeMyVerificationDocument,
  getMySignedDocumentUrl,
} from '../media-assets/verificationDocument.service.js';
import { buildRequestContext } from '../media-assets/mediaAsset.service.js';
import { MEDIA_ENTITY_TYPE, MEDIA_PURPOSE } from '../../shared/constants/mediaAssetConstants.js';

export const listMyDocuments = asyncHandler(async (req, res) => {
  const profile = await getOrCreateVeterinarianProfile(req.user.id);
  const documents = await listMyVerificationDocuments({
    entityType: MEDIA_ENTITY_TYPE.VETERINARIAN,
    entityMongoId: profile._id,
  });
  new ApiResponse(200, { documents }, 'Verification documents retrieved').send(res);
});

export const uploadMyDocument = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw ApiError.badRequest('No file was uploaded');
  }
  const profile = await getOrCreateVeterinarianProfile(req.user.id);
  const mediaAsset = await uploadMyVerificationDocument({
    entityType: MEDIA_ENTITY_TYPE.VETERINARIAN,
    purpose: MEDIA_PURPOSE.VETERINARIAN_VERIFICATION_DOCUMENT,
    profile,
    entityBusinessIdField: 'veterinarianId',
    userId: req.user.id,
    file: req.file,
    requestContext: buildRequestContext(req),
  });
  new ApiResponse(
    201,
    { document: { mediaAssetId: mediaAsset.mediaAssetId, originalFilename: mediaAsset.originalFilename } },
    'Verification document uploaded'
  ).send(res);
});

export const removeMyDocument = asyncHandler(async (req, res) => {
  const profile = await getOrCreateVeterinarianProfile(req.user.id);
  await removeMyVerificationDocument({
    entityType: MEDIA_ENTITY_TYPE.VETERINARIAN,
    entityMongoId: profile._id,
    mediaAssetId: req.params.mediaAssetId,
    profile,
    userId: req.user.id,
    requestContext: buildRequestContext(req),
  });
  new ApiResponse(200, null, 'Verification document removed').send(res);
});

export const getMyDocumentAccessUrl = asyncHandler(async (req, res) => {
  const profile = await getOrCreateVeterinarianProfile(req.user.id);
  const access = await getMySignedDocumentUrl({
    entityType: MEDIA_ENTITY_TYPE.VETERINARIAN,
    entityMongoId: profile._id,
    mediaAssetId: req.params.mediaAssetId,
    userId: req.user.id,
    requestContext: buildRequestContext(req),
  });
  new ApiResponse(200, access, 'Signed access URL generated').send(res);
});
