import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import {
  getMyProviderProfile,
  updateMyProviderProfile,
  submitMyProviderProfile,
} from './provider.controller.js';
import { validateProviderUpdateInput } from './provider.validator.js';

const router = Router();

router.use(authMiddleware, authorizeRoles(ROLES.SERVICE_PROVIDER));

router.get('/me', getMyProviderProfile);
router.patch('/me', validateProviderUpdateInput, updateMyProviderProfile);
router.post('/me/submit', submitMyProviderProfile);

export default router;
