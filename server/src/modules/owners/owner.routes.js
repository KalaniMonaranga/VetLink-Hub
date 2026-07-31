import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import { getMyOwnerProfile, updateMyOwnerProfile } from './owner.controller.js';
import { validateOwnerUpdateInput } from './owner.validator.js';

const router = Router();

router.use(authMiddleware, authorizeRoles(ROLES.OWNER));

router.get('/me', getMyOwnerProfile);
router.patch('/me', validateOwnerUpdateInput, updateMyOwnerProfile);

export default router;
