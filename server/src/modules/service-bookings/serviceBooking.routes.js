import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { approvedProviderMiddleware } from '../../middleware/approvedProviderMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import {
  create,
  listMine,
  getMine,
  cancelByOwner,
  listForProvider,
  getForProvider,
  accept,
  reject,
  start,
  complete,
  cancelByProvider,
} from './serviceBooking.controller.js';
import {
  validateServiceBookingCreateInput,
  validateCancelInput,
  validateRejectInput,
  validateServiceBookingIdParam,
} from './serviceBooking.validator.js';
import { marketplaceBookingRateLimiter } from '../../middleware/rateLimitMiddleware.js';

const ownerAccess = [authMiddleware, authorizeRoles(ROLES.OWNER)];

export const petServiceBookingRouter = Router({ mergeParams: true });

petServiceBookingRouter.post(
  '/',
  ...ownerAccess,
  marketplaceBookingRateLimiter,
  validateServiceBookingCreateInput,
  create
);

export const serviceBookingRouter = Router();

serviceBookingRouter.get('/', ...ownerAccess, listMine);
serviceBookingRouter.get('/:serviceBookingId', ...ownerAccess, validateServiceBookingIdParam, getMine);
serviceBookingRouter.patch(
  '/:serviceBookingId/cancel',
  ...ownerAccess,
  validateServiceBookingIdParam,
  validateCancelInput,
  cancelByOwner
);

const providerAccess = [authMiddleware, authorizeRoles(ROLES.SERVICE_PROVIDER), approvedProviderMiddleware];

export const providerServiceBookingRouter = Router();

providerServiceBookingRouter.get('/', ...providerAccess, listForProvider);
providerServiceBookingRouter.get('/:serviceBookingId', ...providerAccess, validateServiceBookingIdParam, getForProvider);
providerServiceBookingRouter.patch('/:serviceBookingId/accept', ...providerAccess, validateServiceBookingIdParam, accept);
providerServiceBookingRouter.patch(
  '/:serviceBookingId/reject',
  ...providerAccess,
  validateServiceBookingIdParam,
  validateRejectInput,
  reject
);
providerServiceBookingRouter.patch('/:serviceBookingId/start', ...providerAccess, validateServiceBookingIdParam, start);
providerServiceBookingRouter.patch('/:serviceBookingId/complete', ...providerAccess, validateServiceBookingIdParam, complete);
providerServiceBookingRouter.patch(
  '/:serviceBookingId/cancel',
  ...providerAccess,
  validateServiceBookingIdParam,
  validateCancelInput,
  cancelByProvider
);

export default serviceBookingRouter;
