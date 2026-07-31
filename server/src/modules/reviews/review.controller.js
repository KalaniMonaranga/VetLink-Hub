import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { writeAuditLog } from '../../shared/helpers/writeAuditLog.js';
import {
  createReview,
  listMyReviews,
  updateReview,
  softDeleteReview,
  listReviewsForProvider,
  respondToReview,
  listPublicReviewsForServiceListing,
  listPublicReviewsForProvider,
  listReviewsForAdmin,
  getReviewForAdmin,
  hideReview,
  unhideReview,
  flagReview,
} from './review.service.js';

export const create = asyncHandler(async (req, res) => {
  const review = await createReview(req.user.id, req.params.serviceBookingId, req.sanitizedBody);
  new ApiResponse(201, { review }, 'Review submitted').send(res);
});

export const listMine = asyncHandler(async (req, res) => {
  const reviews = await listMyReviews(req.user.id);
  new ApiResponse(200, { reviews }, 'Your reviews retrieved').send(res);
});

export const update = asyncHandler(async (req, res) => {
  const review = await updateReview(req.user.id, req.params.reviewId, req.sanitizedBody);
  new ApiResponse(200, { review }, 'Review updated').send(res);
});

export const remove = asyncHandler(async (req, res) => {
  await softDeleteReview(req.user.id, req.params.reviewId);
  new ApiResponse(200, null, 'Review deleted').send(res);
});

export const listForProvider = asyncHandler(async (req, res) => {
  const reviews = await listReviewsForProvider(req.user.id);
  new ApiResponse(200, { reviews }, 'Reviews retrieved').send(res);
});

export const respond = asyncHandler(async (req, res) => {
  const review = await respondToReview(req.user.id, req.params.reviewId, req.body.message);
  new ApiResponse(200, { review }, 'Response added').send(res);
});

export const listForServiceListing = asyncHandler(async (req, res) => {
  const result = await listPublicReviewsForServiceListing(req.params.serviceListingId);
  new ApiResponse(200, result, 'Reviews retrieved').send(res);
});

export const listForProviderPublic = asyncHandler(async (req, res) => {
  const result = await listPublicReviewsForProvider(req.params.providerId);
  new ApiResponse(200, result, 'Reviews retrieved').send(res);
});

const buildRequestContext = (req) => ({
  requestId: req.requestId,
  method: req.method,
  route: req.originalUrl,
  ipAddress: req.ip,
  userAgent: req.headers['user-agent'],
});

export const listForAdmin = asyncHandler(async (req, res) => {
  const result = await listReviewsForAdmin(req.parsedQuery);
  new ApiResponse(200, result, 'Reviews retrieved').send(res);
});

export const getForAdmin = asyncHandler(async (req, res) => {
  const review = await getReviewForAdmin(req.params.reviewId);
  new ApiResponse(200, { review }, 'Review retrieved').send(res);
});

export const hide = asyncHandler(async (req, res) => {
  const review = await hideReview(req.user.id, req.params.reviewId, req.body.moderationReason);

  await writeAuditLog({
    actor: req.user.id,
    action: 'hide',
    entityType: 'review',
    entityId: review.reviewId,
    entityMongoId: review._id,
    description: `Hid review ${review.reviewId}`,
    requestContext: buildRequestContext(req),
    result: 'success',
  });

  new ApiResponse(200, { review }, 'Review hidden').send(res);
});

export const unhide = asyncHandler(async (req, res) => {
  const review = await unhideReview(req.user.id, req.params.reviewId);

  await writeAuditLog({
    actor: req.user.id,
    action: 'unhide',
    entityType: 'review',
    entityId: review.reviewId,
    entityMongoId: review._id,
    description: `Unhid review ${review.reviewId}`,
    requestContext: buildRequestContext(req),
    result: 'success',
  });

  new ApiResponse(200, { review }, 'Review unhidden').send(res);
});

export const flag = asyncHandler(async (req, res) => {
  const review = await flagReview(req.user.id, req.params.reviewId, req.body.moderationReason);

  await writeAuditLog({
    actor: req.user.id,
    action: 'flag',
    entityType: 'review',
    entityId: review.reviewId,
    entityMongoId: review._id,
    description: `Flagged review ${review.reviewId}`,
    requestContext: buildRequestContext(req),
    result: 'success',
  });

  new ApiResponse(200, { review }, 'Review flagged').send(res);
});
