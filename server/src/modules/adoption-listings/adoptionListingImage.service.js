import { AdoptionListing } from './adoptionListing.model.js';
import { MediaAsset } from '../media-assets/mediaAsset.model.js';
import { ApiError } from '../../core/ApiError.js';
import {
  uploadMediaAsset,
  deleteMediaAssetById,
  listActiveMediaAssets,
  findActiveMediaAssetOrThrow,
  toSafeMediaAssetList,
} from '../media-assets/mediaAsset.service.js';
import { MEDIA_ENTITY_TYPE, MEDIA_PURPOSE, MEDIA_ASSET_STATUS } from '../../shared/constants/mediaAssetConstants.js';

export const findMyListingOrThrow = async (providerUserId, adoptionListingId) => {
  const listing = await AdoptionListing.findOne({ adoptionListingId, provider: providerUserId });
  if (!listing) {
    throw ApiError.notFound('Adoption listing not found');
  }
  return listing;
};

export const listAdoptionListingImages = async (listingMongoId) => {
  const assets = await listActiveMediaAssets({
    entityType: MEDIA_ENTITY_TYPE.ADOPTION_LISTING,
    entityMongoId: listingMongoId,
  });
  return toSafeMediaAssetList(assets);
};

export const uploadAdoptionListingImage = async ({ listing, userId, file, requestContext }) => {
  const currentCount = await MediaAsset.countDocuments({
    entityType: MEDIA_ENTITY_TYPE.ADOPTION_LISTING,
    entityId: listing._id,
    status: MEDIA_ASSET_STATUS.ACTIVE,
  });

  const mediaAsset = await uploadMediaAsset({
    file,
    purpose: MEDIA_PURPOSE.ADOPTION_LISTING_IMAGE,
    entityType: MEDIA_ENTITY_TYPE.ADOPTION_LISTING,
    entityMongoId: listing._id,
    entityBusinessId: listing.adoptionListingId,
    uploaderUserId: userId,
    ownerUserId: listing.provider,
    isDocument: false,
    actorRequestContext: requestContext,
  });

  // The lowest position is the cover image, so appending at currentCount
  // preserves upload order and the first-ever upload always becomes cover.
  mediaAsset.position = currentCount;
  await mediaAsset.save();

  return mediaAsset;
};

export const removeAdoptionListingImage = async ({ listingMongoId, mediaAssetId, userId, requestContext }) => {
  const mediaAsset = await findActiveMediaAssetOrThrow({
    mediaAssetId,
    entityType: MEDIA_ENTITY_TYPE.ADOPTION_LISTING,
    entityMongoId: listingMongoId,
  });

  await deleteMediaAssetById({
    mediaAsset,
    actorUserId: userId,
    actorRequestContext: requestContext,
    reason: `Removed adoption listing image ${mediaAsset.mediaAssetId}`,
  });

  // Re-pack remaining positions to a contiguous 0..n-1 sequence so there is
  // never a gap where the "first active image" (cover image) rule could
  // point at a removed asset.
  const remaining = await listActiveMediaAssets({
    entityType: MEDIA_ENTITY_TYPE.ADOPTION_LISTING,
    entityMongoId: listingMongoId,
  });
  await Promise.all(remaining.map((asset, index) => {
    if (asset.position === index) return null;
    asset.position = index;
    return asset.save();
  }));
};

/**
 * Reorders images by accepting the full ordered list of mediaAssetIds and
 * assigning positions 0..n-1 accordingly. Rejects if the set of IDs doesn't
 * exactly match the listing's current active images (no partial reorders,
 * no injecting another listing's asset ID) and never allows duplicate
 * position numbers by construction (positions are derived from array index).
 */
export const reorderAdoptionListingImages = async ({ listingMongoId, orderedMediaAssetIds }) => {
  const activeAssets = await listActiveMediaAssets({
    entityType: MEDIA_ENTITY_TYPE.ADOPTION_LISTING,
    entityMongoId: listingMongoId,
  });

  const activeIds = new Set(activeAssets.map((asset) => asset.mediaAssetId));
  const requestedIds = new Set(orderedMediaAssetIds);

  if (
    orderedMediaAssetIds.length !== activeAssets.length ||
    activeAssets.some((asset) => !requestedIds.has(asset.mediaAssetId)) ||
    orderedMediaAssetIds.some((id) => !activeIds.has(id))
  ) {
    throw ApiError.badRequest('The reorder list must include exactly the listing\'s current active images');
  }

  const assetsById = new Map(activeAssets.map((asset) => [asset.mediaAssetId, asset]));
  await Promise.all(
    orderedMediaAssetIds.map((mediaAssetId, index) => {
      const asset = assetsById.get(mediaAssetId);
      asset.position = index;
      return asset.save();
    })
  );

  return listAdoptionListingImages(listingMongoId);
};
