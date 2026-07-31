import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { approvedVeterinarianMiddleware } from '../../middleware/approvedVeterinarianMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import { checkConflicts } from './conflictDetector.controller.js';

const router = Router({ mergeParams: true });

router.post(
  '/check-conflicts',
  authMiddleware,
  authorizeRoles(ROLES.VETERINARIAN),
  approvedVeterinarianMiddleware,
  checkConflicts
);

export default router;
