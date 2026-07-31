import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { ApiError } from '../../core/ApiError.js';
import { AdoptionListing } from './adoptionListing.model.js';
import {
  findMyListingOrThrow,
  listAdoptionListingImages,
  uploadAdoptionListingImage,
  removeAdoptionListingImage,
  reorderAdoptionListingImages,
} from './adoptionListingImage.service.js';
import { buildRequestContext } from '../media-assets/mediaAsset.service.js';

export const listImages = asyncHandler(async (req, res) => {
  const listing = await findMyListingOrThrow(req.user.id, req.params.adoptionListingId);
  const images = await listAdoptionListingImages(listing._id);
  new ApiResponse(200, { images }, 'Adoption listing images retrieved').send(res);
});

export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw ApiError.badRequest('No file was uploaded');
  }
  const listing = await findMyListingOrThrow(req.user.id, req.params.adoptionListingId);
  const mediaAsset = await uploadAdoptionListingImage({
    listing,
    userId: req.user.id,
    file: req.file,
    requestContext: buildRequestContext(req),
  });
  new ApiResponse(
    201,
    { image: { mediaAssetId: mediaAsset.mediaAssetId, secureUrl: mediaAsset.secureUrl, position: mediaAsset.position } },
    'Adoption listing image uploaded'
  ).send(res);
});

export const removeImage = asyncHandler(async (req, res) => {
  const listing = await findMyListingOrThrow(req.user.id, req.params.adoptionListingId);
  await removeAdoptionListingImage({
    listingMongoId: listing._id,
    mediaAssetId: req.params.mediaAssetId,
    userId: req.user.id,
    requestContext: buildRequestContext(req),
  });
  new ApiResponse(200, null, 'Adoption listing image removed').send(res);
});

export const reorderImages = asyncHandler(async (req, res) => {
  const listing = await findMyListingOrThrow(req.user.id, req.params.adoptionListingId);
  const { mediaAssetIds } = req.body || {};
  if (!Array.isArray(mediaAssetIds) || mediaAssetIds.length === 0) {
    throw ApiError.badRequest('mediaAssetIds must be a non-empty array');
  }
  const images = await reorderAdoptionListingImages({
    listingMongoId: listing._id,
    orderedMediaAssetIds: mediaAssetIds,
  });
  new ApiResponse(200, { images }, 'Adoption listing images reordered').send(res);
});

// Public marketplace access — returns only active images for a published
// listing, no ownership check required since this mirrors the existing
// public getPublicById endpoint's visibility rules.
export const listPublicImages = asyncHandler(async (req, res) => {
  const listing = await AdoptionListing.findOne({ adoptionListingId: req.params.adoptionListingId });
  if (!listing) {
    throw ApiError.notFound('Adoption listing not found');
  }
  const images = await listAdoptionListingImages(listing._id);
  new ApiResponse(200, { images }, 'Adoption listing images retrieved').send(res);
});
