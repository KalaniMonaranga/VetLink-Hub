import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { approvedProviderMiddleware } from '../../middleware/approvedProviderMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import {
  create,
  listMine,
  update,
  remove,
  listForProvider,
  respond,
  listForServiceListing,
  listForProviderPublic,
  listForAdmin,
  getForAdmin,
  hide,
  unhide,
  flag,
} from './review.controller.js';
import {
  validateReviewCreateInput,
  validateReviewUpdateInput,
  validateProviderResponseInput,
  validateModerationInput,
  validateReviewIdParam,
  validateAdminReviewListQuery,
} from './review.validator.js';

const ownerAccess = [authMiddleware, authorizeRoles(ROLES.OWNER)];

export const bookingReviewRouter = Router({ mergeParams: true });

bookingReviewRouter.post('/', ...ownerAccess, validateReviewCreateInput, create);

export const reviewRouter = Router();

reviewRouter.get('/me', ...ownerAccess, listMine);
reviewRouter.patch('/:reviewId', ...ownerAccess, validateReviewIdParam, validateReviewUpdateInput, update);
reviewRouter.delete('/:reviewId', ...ownerAccess, validateReviewIdParam, remove);

const providerAccess = [authMiddleware, authorizeRoles(ROLES.SERVICE_PROVIDER), approvedProviderMiddleware];

export const providerReviewRouter = Router();

providerReviewRouter.get('/', ...providerAccess, listForProvider);
providerReviewRouter.patch(
  '/:reviewId/respond',
  ...providerAccess,
  validateReviewIdParam,
  validateProviderResponseInput,
  respond
);

export const marketplaceReviewRoutes = (router) => {
  router.get('/services/:serviceListingId/reviews', listForServiceListing);
  router.get('/providers/:providerId/reviews', listForProviderPublic);
};

const adminAccess = [authMiddleware, authorizeRoles(ROLES.ADMIN)];

export const adminReviewRouter = Router();

adminReviewRouter.get('/', ...adminAccess, validateAdminReviewListQuery, listForAdmin);
adminReviewRouter.get('/:reviewId', ...adminAccess, validateReviewIdParam, getForAdmin);
adminReviewRouter.patch(
  '/:reviewId/hide',
  ...adminAccess,
  validateReviewIdParam,
  validateModerationInput,
  hide
);
adminReviewRouter.patch('/:reviewId/unhide', ...adminAccess, validateReviewIdParam, unhide);
adminReviewRouter.patch(
  '/:reviewId/flag',
  ...adminAccess,
  validateReviewIdParam,
  validateModerationInput,
  flag
);

export default reviewRouter;
