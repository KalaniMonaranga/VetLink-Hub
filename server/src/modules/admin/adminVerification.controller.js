import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { ApiError } from '../../core/ApiError.js';
import { writeAuditLog } from '../../shared/helpers/writeAuditLog.js';
import {
  listPendingVeterinarians,
  getVeterinarianById,
  listPendingProviders,
  getProviderById,
  approveVeterinarian,
  rejectVeterinarian,
  suspendVeterinarian,
  approveProvider,
  rejectProvider,
  suspendProvider,
} from './adminVerification.service.js';
import {
  listVerificationDocumentsForAdmin,
  getSignedDocumentUrlForAdmin,
} from '../media-assets/verificationDocument.service.js';
import { buildRequestContext } from '../media-assets/mediaAsset.service.js';
import { MEDIA_ENTITY_TYPE } from '../../shared/constants/mediaAssetConstants.js';

const requireRejectionReason = (req) => {
  const { rejectionReason } = req.body || {};
  if (!rejectionReason || !rejectionReason.trim()) {
    throw ApiError.badRequest('A rejection reason is required');
  }
  return rejectionReason.trim();
};

const logVerificationAction = (req, { action, entityType, entityId, entityMongoId, description }) =>
  writeAuditLog({
    actor: req.user.id,
    action,
    entityType,
    entityId,
    entityMongoId,
    description,
    requestContext: buildRequestContext(req),
    result: 'success',
  });

export const getPendingVeterinarians = asyncHandler(async (req, res) => {
  const veterinarians = await listPendingVeterinarians();
  new ApiResponse(200, { veterinarians }, 'Pending veterinarians retrieved').send(res);
});

export const getVeterinarianProfile = asyncHandler(async (req, res) => {
  const veterinarian = await getVeterinarianById(req.params.veterinarianId);
  new ApiResponse(200, { veterinarian }, 'Veterinarian profile retrieved').send(res);
});

export const approveVeterinarianHandler = asyncHandler(async (req, res) => {
  const veterinarian = await approveVeterinarian(req.params.veterinarianId, req.user.id);

  await logVerificationAction(req, {
    action: 'approve',
    entityType: 'veterinarian',
    entityId: veterinarian.veterinarianId,
    entityMongoId: veterinarian._id,
    description: `Approved veterinarian ${veterinarian.veterinarianId}`,
  });

  new ApiResponse(200, { veterinarian }, 'Veterinarian approved').send(res);
});

export const rejectVeterinarianHandler = asyncHandler(async (req, res) => {
  const rejectionReason = requireRejectionReason(req);
  const veterinarian = await rejectVeterinarian(
    req.params.veterinarianId,
    req.user.id,
    rejectionReason
  );

  await logVerificationAction(req, {
    action: 'reject',
    entityType: 'veterinarian',
    entityId: veterinarian.veterinarianId,
    entityMongoId: veterinarian._id,
    description: `Rejected veterinarian ${veterinarian.veterinarianId}`,
  });

  new ApiResponse(200, { veterinarian }, 'Veterinarian rejected').send(res);
});

export const listVeterinarianDocuments = asyncHandler(async (req, res) => {
  const veterinarian = await getVeterinarianById(req.params.veterinarianId);
  const documents = await listVerificationDocumentsForAdmin({
    entityType: MEDIA_ENTITY_TYPE.VETERINARIAN,
    entityMongoId: veterinarian._id,
  });
  new ApiResponse(200, { documents }, 'Verification documents retrieved').send(res);
});

export const getVeterinarianDocumentAccessUrl = asyncHandler(async (req, res) => {
  const veterinarian = await getVeterinarianById(req.params.veterinarianId);
  const access = await getSignedDocumentUrlForAdmin({
    entityType: MEDIA_ENTITY_TYPE.VETERINARIAN,
    entityMongoId: veterinarian._id,
    mediaAssetId: req.params.mediaAssetId,
    adminUserId: req.user.id,
    requestContext: buildRequestContext(req),
  });
  new ApiResponse(200, access, 'Signed access URL generated').send(res);
});

export const suspendVeterinarianHandler = asyncHandler(async (req, res) => {
  const veterinarian = await suspendVeterinarian(req.params.veterinarianId, req.user.id);

  await logVerificationAction(req, {
    action: 'suspend',
    entityType: 'veterinarian',
    entityId: veterinarian.veterinarianId,
    entityMongoId: veterinarian._id,
    description: `Suspended veterinarian ${veterinarian.veterinarianId}`,
  });

  new ApiResponse(200, { veterinarian }, 'Veterinarian suspended').send(res);
});

export const getPendingProviders = asyncHandler(async (req, res) => {
  const providers = await listPendingProviders();
  new ApiResponse(200, { providers }, 'Pending providers retrieved').send(res);
});

export const getProviderProfile = asyncHandler(async (req, res) => {
  const provider = await getProviderById(req.params.providerId);
  new ApiResponse(200, { provider }, 'Provider profile retrieved').send(res);
});

export const approveProviderHandler = asyncHandler(async (req, res) => {
  const provider = await approveProvider(req.params.providerId, req.user.id);

  await logVerificationAction(req, {
    action: 'approve',
    entityType: 'provider',
    entityId: provider.providerId,
    entityMongoId: provider._id,
    description: `Approved provider ${provider.providerId}`,
  });

  new ApiResponse(200, { provider }, 'Provider approved').send(res);
});

export const rejectProviderHandler = asyncHandler(async (req, res) => {
  const rejectionReason = requireRejectionReason(req);
  const provider = await rejectProvider(req.params.providerId, req.user.id, rejectionReason);

  await logVerificationAction(req, {
    action: 'reject',
    entityType: 'provider',
    entityId: provider.providerId,
    entityMongoId: provider._id,
    description: `Rejected provider ${provider.providerId}`,
  });

  new ApiResponse(200, { provider }, 'Provider rejected').send(res);
});

export const listProviderDocuments = asyncHandler(async (req, res) => {
  const provider = await getProviderById(req.params.providerId);
  const documents = await listVerificationDocumentsForAdmin({
    entityType: MEDIA_ENTITY_TYPE.SERVICE_PROVIDER,
    entityMongoId: provider._id,
  });
  new ApiResponse(200, { documents }, 'Verification documents retrieved').send(res);
});

export const getProviderDocumentAccessUrl = asyncHandler(async (req, res) => {
  const provider = await getProviderById(req.params.providerId);
  const access = await getSignedDocumentUrlForAdmin({
    entityType: MEDIA_ENTITY_TYPE.SERVICE_PROVIDER,
    entityMongoId: provider._id,
    mediaAssetId: req.params.mediaAssetId,
    adminUserId: req.user.id,
    requestContext: buildRequestContext(req),
  });
  new ApiResponse(200, access, 'Signed access URL generated').send(res);
});

export const suspendProviderHandler = asyncHandler(async (req, res) => {
  const provider = await suspendProvider(req.params.providerId, req.user.id);

  await logVerificationAction(req, {
    action: 'suspend',
    entityType: 'provider',
    entityId: provider.providerId,
    entityMongoId: provider._id,
    description: `Suspended provider ${provider.providerId}`,
  });

  new ApiResponse(200, { provider }, 'Provider suspended').send(res);
});
