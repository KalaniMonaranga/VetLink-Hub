import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { approvedProviderMiddleware } from '../../middleware/approvedProviderMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import {
  getMine,
  updateMine,
  addClosure,
  removeClosure,
  getPublicAvailability,
} from './providerAvailability.controller.js';
import {
  validateWeeklyHoursInput,
  validateClosurePeriodInput,
  validateClosurePeriodIndexParam,
} from './providerAvailability.validator.js';

const providerAccess = [authMiddleware, authorizeRoles(ROLES.SERVICE_PROVIDER), approvedProviderMiddleware];

export const providerAvailabilityRouter = Router();

providerAvailabilityRouter.get('/me', ...providerAccess, getMine);
providerAvailabilityRouter.patch('/me', ...providerAccess, validateWeeklyHoursInput, updateMine);
providerAvailabilityRouter.post('/me/closures', ...providerAccess, validateClosurePeriodInput, addClosure);
providerAvailabilityRouter.delete(
  '/me/closures/:index',
  ...providerAccess,
  validateClosurePeriodIndexParam,
  removeClosure
);

export const publicProviderAvailabilityRouter = Router();

publicProviderAvailabilityRouter.get('/providers/:providerId/availability', authMiddleware, getPublicAvailability);

export default providerAvailabilityRouter;
