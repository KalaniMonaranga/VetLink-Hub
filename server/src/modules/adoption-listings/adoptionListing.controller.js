import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { writeAuditLog } from '../../shared/helpers/writeAuditLog.js';
import {
  createAdoptionListing,
  listMyAdoptionListings,
  getMyAdoptionListingById,
  updateAdoptionListing,
  publishAdoptionListing,
  closeAdoptionListing,
  markAdoptionListingAdopted,
  searchPublicAdoptionListings,
  getPublicAdoptionListingById,
  listAdoptionListingsForAdmin,
  getAdoptionListingForAdmin,
  suspendAdoptionListingAsAdmin,
} from './adoptionListing.service.js';

export const create = asyncHandler(async (req, res) => {
  const listing = await createAdoptionListing(req.user.id, req.provider, req.sanitizedBody);
  new ApiResponse(201, { listing }, 'Adoption listing created').send(res);
});

export const listMine = asyncHandler(async (req, res) => {
  const listings = await listMyAdoptionListings(req.user.id);
  new ApiResponse(200, { listings }, 'Your adoption listings retrieved').send(res);
});

export const getMine = asyncHandler(async (req, res) => {
  const listing = await getMyAdoptionListingById(req.user.id, req.params.adoptionListingId);
  new ApiResponse(200, { listing }, 'Adoption listing retrieved').send(res);
});

export const update = asyncHandler(async (req, res) => {
  const listing = await updateAdoptionListing(req.user.id, req.params.adoptionListingId, req.sanitizedBody);
  new ApiResponse(200, { listing }, 'Adoption listing updated').send(res);
});

export const publish = asyncHandler(async (req, res) => {
  const listing = await publishAdoptionListing(req.user.id, req.params.adoptionListingId);
  new ApiResponse(200, { listing }, 'Adoption listing published').send(res);
});

export const close = asyncHandler(async (req, res) => {
  const listing = await closeAdoptionListing(req.user.id, req.params.adoptionListingId);
  new ApiResponse(200, { listing }, 'Adoption listing closed').send(res);
});

export const markAdopted = asyncHandler(async (req, res) => {
  const listing = await markAdoptionListingAdopted(req.user.id, req.params.adoptionListingId);

  await writeAuditLog({
    actor: req.user.id,
    action: 'update',
    entityType: 'adoption_listing',
    entityId: listing.adoptionListingId,
    entityMongoId: listing._id,
    description: `Marked adoption listing ${listing.adoptionListingId} as adopted`,
    requestContext: {
      requestId: req.requestId,
      method: req.method,
      route: req.originalUrl,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    },
    result: 'success',
    metadata: { status: listing.status },
  });

  new ApiResponse(200, { listing }, 'Adoption listing marked as adopted').send(res);
});

export const search = asyncHandler(async (req, res) => {
  const listings = await searchPublicAdoptionListings(req.query);
  new ApiResponse(200, { listings }, 'Adoption listings retrieved').send(res);
});

export const getPublicById = asyncHandler(async (req, res) => {
  const listing = await getPublicAdoptionListingById(req.params.adoptionListingId);
  new ApiResponse(200, { listing }, 'Adoption listing retrieved').send(res);
});

const buildRequestContext = (req) => ({
  requestId: req.requestId,
  method: req.method,
  route: req.originalUrl,
  ipAddress: req.ip,
  userAgent: req.headers['user-agent'],
});

export const listForAdmin = asyncHandler(async (req, res) => {
  const result = await listAdoptionListingsForAdmin(req.parsedQuery);
  new ApiResponse(200, result, 'Adoption listings retrieved').send(res);
});

export const getForAdmin = asyncHandler(async (req, res) => {
  const listing = await getAdoptionListingForAdmin(req.params.adoptionListingId);
  new ApiResponse(200, { listing }, 'Adoption listing retrieved').send(res);
});

export const suspendForAdmin = asyncHandler(async (req, res) => {
  const listing = await suspendAdoptionListingAsAdmin(req.params.adoptionListingId);

  await writeAuditLog({
    actor: req.user.id,
    action: 'suspend',
    entityType: 'adoption_listing',
    entityId: listing.adoptionListingId,
    entityMongoId: listing._id,
    description: `Suspended adoption listing ${listing.adoptionListingId}`,
    metadata: { moderationReason: req.body.moderationReason },
    requestContext: buildRequestContext(req),
    result: 'success',
  });

  new ApiResponse(200, { listing }, 'Adoption listing suspended').send(res);
});
