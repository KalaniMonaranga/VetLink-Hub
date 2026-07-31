import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { approvedProviderMiddleware } from '../../middleware/approvedProviderMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import {
  create,
  listMine,
  getMine,
  withdraw,
  listForProvider,
  getForProvider,
  review,
  approve,
  reject,
} from './adoptionApplication.controller.js';
import {
  validateApplicationCreateInput,
  validateRejectInput,
  validateAdoptionApplicationIdParam,
} from './adoptionApplication.validator.js';
import { adoptionApplicationRateLimiter } from '../../middleware/rateLimitMiddleware.js';

const ownerAccess = [authMiddleware, authorizeRoles(ROLES.OWNER)];

export const listingApplicationRouter = Router({ mergeParams: true });

listingApplicationRouter.post(
  '/',
  ...ownerAccess,
  adoptionApplicationRateLimiter,
  validateApplicationCreateInput,
  create
);

export const applicationRouter = Router();

applicationRouter.get('/', ...ownerAccess, listMine);
applicationRouter.get('/:adoptionApplicationId', ...ownerAccess, validateAdoptionApplicationIdParam, getMine);
applicationRouter.patch(
  '/:adoptionApplicationId/withdraw',
  ...ownerAccess,
  validateAdoptionApplicationIdParam,
  withdraw
);

const providerAccess = [authMiddleware, authorizeRoles(ROLES.SERVICE_PROVIDER), approvedProviderMiddleware];

export const providerApplicationRouter = Router();

providerApplicationRouter.get('/', ...providerAccess, listForProvider);
providerApplicationRouter.get(
  '/:adoptionApplicationId',
  ...providerAccess,
  validateAdoptionApplicationIdParam,
  getForProvider
);
providerApplicationRouter.patch(
  '/:adoptionApplicationId/review',
  ...providerAccess,
  validateAdoptionApplicationIdParam,
  review
);
providerApplicationRouter.patch(
  '/:adoptionApplicationId/approve',
  ...providerAccess,
  validateAdoptionApplicationIdParam,
  approve
);
providerApplicationRouter.patch(
  '/:adoptionApplicationId/reject',
  ...providerAccess,
  validateAdoptionApplicationIdParam,
  validateRejectInput,
  reject
);

export default applicationRouter;
