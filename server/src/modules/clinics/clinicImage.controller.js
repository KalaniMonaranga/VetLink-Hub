import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { ApiError } from '../../core/ApiError.js';
import { Clinic } from './clinic.model.js';
import {
  listClinicImages,
  uploadClinicImage,
  removeClinicImage,
  setPrimaryClinicImage,
} from './clinicImage.service.js';
import { buildRequestContext } from '../media-assets/mediaAsset.service.js';

const findClinicOrThrow = async (clinicId) => {
  const clinic = await Clinic.findOne({ clinicId });
  if (!clinic) {
    throw ApiError.notFound('Clinic not found');
  }
  return clinic;
};

export const listImages = asyncHandler(async (req, res) => {
  const clinic = await findClinicOrThrow(req.params.clinicId);
  const images = await listClinicImages(clinic._id);
  new ApiResponse(200, { images }, 'Clinic images retrieved').send(res);
});

export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw ApiError.badRequest('No file was uploaded');
  }
  const mediaAsset = await uploadClinicImage({
    clinic: req.clinic,
    userId: req.user.id,
    file: req.file,
    requestContext: buildRequestContext(req),
  });
  new ApiResponse(
    201,
    { image: { mediaAssetId: mediaAsset.mediaAssetId, secureUrl: mediaAsset.secureUrl, isPrimary: mediaAsset.isPrimary } },
    'Clinic image uploaded'
  ).send(res);
});

export const removeImage = asyncHandler(async (req, res) => {
  await removeClinicImage({
    clinicMongoId: req.clinic._id,
    mediaAssetId: req.params.mediaAssetId,
    userId: req.user.id,
    requestContext: buildRequestContext(req),
  });
  new ApiResponse(200, null, 'Clinic image removed').send(res);
});

export const setPrimary = asyncHandler(async (req, res) => {
  const mediaAsset = await setPrimaryClinicImage({
    clinicMongoId: req.clinic._id,
    mediaAssetId: req.params.mediaAssetId,
  });
  new ApiResponse(200, { mediaAssetId: mediaAsset.mediaAssetId, isPrimary: true }, 'Primary image updated').send(res);
});
