import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { approvedProviderMiddleware } from '../../middleware/approvedProviderMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import {
  create,
  listMine,
  getMine,
  update,
  publish,
  pause,
  reactivate,
  remove,
  search,
  getPublicById,
  listForProvider,
  listForAdmin,
  getForAdmin,
  suspendForAdmin,
} from './serviceListing.controller.js';
import {
  validateServiceListingCreateInput,
  validateServiceListingUpdateInput,
  validateServiceListingIdParam,
  validateNearbyMarketplaceQuery,
  validateAdminServiceListingQuery,
  validateAdminModerationInput,
} from './serviceListing.validator.js';

export const providerServiceRouter = Router();

providerServiceRouter.use(
  authMiddleware,
  authorizeRoles(ROLES.SERVICE_PROVIDER),
  approvedProviderMiddleware
);

providerServiceRouter.post('/', validateServiceListingCreateInput, create);
providerServiceRouter.get('/', listMine);
providerServiceRouter.get('/:serviceListingId', validateServiceListingIdParam, getMine);
providerServiceRouter.patch(
  '/:serviceListingId',
  validateServiceListingIdParam,
  validateServiceListingUpdateInput,
  update
);
providerServiceRouter.patch('/:serviceListingId/publish', validateServiceListingIdParam, publish);
providerServiceRouter.patch('/:serviceListingId/pause', validateServiceListingIdParam, pause);
providerServiceRouter.patch('/:serviceListingId/reactivate', validateServiceListingIdParam, reactivate);
providerServiceRouter.delete('/:serviceListingId', validateServiceListingIdParam, remove);

export const marketplaceServiceRouter = Router();

marketplaceServiceRouter.get('/services', validateNearbyMarketplaceQuery, search);
marketplaceServiceRouter.get('/services/:serviceListingId', validateServiceListingIdParam, getPublicById);
marketplaceServiceRouter.get('/providers/:providerId/services', listForProvider);

export const adminServiceListingRouter = Router();

adminServiceListingRouter.use(authMiddleware, authorizeRoles(ROLES.ADMIN));

adminServiceListingRouter.get('/', validateAdminServiceListingQuery, listForAdmin);
adminServiceListingRouter.get('/:serviceListingId', validateServiceListingIdParam, getForAdmin);
adminServiceListingRouter.patch(
  '/:serviceListingId/suspend',
  validateServiceListingIdParam,
  validateAdminModerationInput,
  suspendForAdmin
);

export default providerServiceRouter;
