import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import { list, getById, suspend, reactivate } from './adminUser.controller.js';
import { validateUserListQuery, validateUserIdParam, validateSuspendInput } from './adminUser.validator.js';

const router = Router();

router.use(authMiddleware, authorizeRoles(ROLES.ADMIN));

router.get('/', validateUserListQuery, list);
router.get('/:userId', validateUserIdParam, getById);
router.patch('/:userId/suspend', validateUserIdParam, validateSuspendInput, suspend);
router.patch('/:userId/reactivate', validateUserIdParam, reactivate);

export default router;
