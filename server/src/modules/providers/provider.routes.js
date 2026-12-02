import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import {
  getMyProviderProfile,
  updateMyProviderProfile,
  submitMyProviderProfile,
  nearby,
  getPublicById,
} from './provider.controller.js';
import { validateProviderUpdateInput, validateNearbyProviderQuery } from './provider.validator.js';

const router = Router();

router.get('/nearby', validateNearbyProviderQuery, nearby);

const providerSelfAccess = [authMiddleware, authorizeRoles(ROLES.SERVICE_PROVIDER)];

router.get('/me', ...providerSelfAccess, getMyProviderProfile);
router.patch('/me', ...providerSelfAccess, validateProviderUpdateInput, updateMyProviderProfile);
router.post('/me/submit', ...providerSelfAccess, submitMyProviderProfile);

router.get('/:providerId', getPublicById);

export default router;
