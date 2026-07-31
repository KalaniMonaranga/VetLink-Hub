import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import { grantAccess, listAccess, revokeAccess } from './petAccessGrant.controller.js';
import {
  validateAccessGrantCreateInput,
  validateAccessGrantIdParam,
} from './petAccessGrant.validator.js';

const router = Router({ mergeParams: true });

router.use(authMiddleware, authorizeRoles(ROLES.OWNER));

router.post('/', validateAccessGrantCreateInput, grantAccess);
router.get('/', listAccess);
router.delete('/:accessGrantId', validateAccessGrantIdParam, revokeAccess);

export default router;
