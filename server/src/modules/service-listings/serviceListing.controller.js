import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { writeAuditLog } from '../../shared/helpers/writeAuditLog.js';
import {
  createServiceListing,
  listMyServiceListings,
  getMyServiceListingById,
  updateServiceListing,
  publishServiceListing,
  pauseServiceListing,
  reactivateServiceListing,
  softDeleteServiceListing,
  searchMarketplaceServices,
  getPublicServiceListingById,
  listPublicServicesForProvider,
  listServiceListingsForAdmin,
  getServiceListingForAdmin,
  suspendServiceListingAsAdmin,
} from './serviceListing.service.js';

export const create = asyncHandler(async (req, res) => {
  const listing = await createServiceListing(req.user.id, req.provider, req.sanitizedBody);
  new ApiResponse(201, { listing }, 'Service listing created').send(res);
});

export const listMine = asyncHandler(async (req, res) => {
  const listings = await listMyServiceListings(req.user.id);
  new ApiResponse(200, { listings }, 'Your service listings retrieved').send(res);
});

export const getMine = asyncHandler(async (req, res) => {
  const listing = await getMyServiceListingById(req.user.id, req.params.serviceListingId);
  new ApiResponse(200, { listing }, 'Service listing retrieved').send(res);
});

export const update = asyncHandler(async (req, res) => {
  const listing = await updateServiceListing(req.user.id, req.params.serviceListingId, req.sanitizedBody);
  new ApiResponse(200, { listing }, 'Service listing updated').send(res);
});

const buildRequestContext = (req) => ({
  requestId: req.requestId,
  method: req.method,
  route: req.originalUrl,
  ipAddress: req.ip,
  userAgent: req.headers['user-agent'],
});

export const publish = asyncHandler(async (req, res) => {
  const listing = await publishServiceListing(req.user.id, req.params.serviceListingId);

  await writeAuditLog({
    actor: req.user.id,
    action: 'publish',
    entityType: 'service_listing',
    entityId: listing.serviceListingId,
    entityMongoId: listing._id,
    description: `Published service listing ${listing.serviceListingId}`,
    requestContext: buildRequestContext(req),
    result: 'success',
  });

  new ApiResponse(200, { listing }, 'Service listing published').send(res);
});

export const pause = asyncHandler(async (req, res) => {
  const listing = await pauseServiceListing(req.user.id, req.params.serviceListingId);

  await writeAuditLog({
    actor: req.user.id,
    action: 'pause',
    entityType: 'service_listing',
    entityId: listing.serviceListingId,
    entityMongoId: listing._id,
    description: `Paused service listing ${listing.serviceListingId}`,
    requestContext: buildRequestContext(req),
    result: 'success',
  });

  new ApiResponse(200, { listing }, 'Service listing paused').send(res);
});

export const reactivate = asyncHandler(async (req, res) => {
  const listing = await reactivateServiceListing(req.user.id, req.params.serviceListingId);

  await writeAuditLog({
    actor: req.user.id,
    action: 'reactivate',
    entityType: 'service_listing',
    entityId: listing.serviceListingId,
    entityMongoId: listing._id,
    description: `Reactivated service listing ${listing.serviceListingId}`,
    requestContext: buildRequestContext(req),
    result: 'success',
  });

  new ApiResponse(200, { listing }, 'Service listing reactivated').send(res);
});

export const remove = asyncHandler(async (req, res) => {
  await softDeleteServiceListing(req.user.id, req.params.serviceListingId);
  new ApiResponse(200, null, 'Service listing deactivated').send(res);
});

export const search = asyncHandler(async (req, res) => {
  const listings = await searchMarketplaceServices(req.query);
  new ApiResponse(200, { listings }, 'Marketplace services retrieved').send(res);
});

export const getPublicById = asyncHandler(async (req, res) => {
  const listing = await getPublicServiceListingById(req.params.serviceListingId);
  new ApiResponse(200, { listing }, 'Service listing retrieved').send(res);
});

export const listForProvider = asyncHandler(async (req, res) => {
  const listings = await listPublicServicesForProvider(req.params.providerId);
  new ApiResponse(200, { listings }, 'Provider services retrieved').send(res);
});

export const listForAdmin = asyncHandler(async (req, res) => {
  const result = await listServiceListingsForAdmin(req.parsedQuery);
  new ApiResponse(200, result, 'Service listings retrieved').send(res);
});

export const getForAdmin = asyncHandler(async (req, res) => {
  const listing = await getServiceListingForAdmin(req.params.serviceListingId);
  new ApiResponse(200, { listing }, 'Service listing retrieved').send(res);
});

export const suspendForAdmin = asyncHandler(async (req, res) => {
  const listing = await suspendServiceListingAsAdmin(req.params.serviceListingId);

  await writeAuditLog({
    actor: req.user.id,
    action: 'suspend',
    entityType: 'service_listing',
    entityId: listing.serviceListingId,
    entityMongoId: listing._id,
    description: `Suspended service listing ${listing.serviceListingId}`,
    metadata: { moderationReason: req.body.moderationReason },
    requestContext: buildRequestContext(req),
    result: 'success',
  });

  new ApiResponse(200, { listing }, 'Service listing suspended').send(res);
});
