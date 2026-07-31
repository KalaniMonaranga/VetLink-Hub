import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { approvedVeterinarianMiddleware } from '../../middleware/approvedVeterinarianMiddleware.js';
import {
  clinicStaffMiddleware,
  clinicManagerOnlyMiddleware,
} from '../../middleware/clinicStaffMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import { list, invite, activate, deactivate, remove } from './clinicStaff.controller.js';
import { validateInviteStaffInput, validateClinicStaffIdParam } from './clinicStaff.validator.js';

const router = Router({ mergeParams: true });

const staffAccess = [
  authMiddleware,
  authorizeRoles(ROLES.VETERINARIAN),
  approvedVeterinarianMiddleware,
  clinicStaffMiddleware,
];

router.get('/', ...staffAccess, list);
router.post('/', ...staffAccess, clinicManagerOnlyMiddleware, validateInviteStaffInput, invite);
router.patch(
  '/:clinicStaffId/activate',
  ...staffAccess,
  clinicManagerOnlyMiddleware,
  validateClinicStaffIdParam,
  activate
);
router.patch(
  '/:clinicStaffId/deactivate',
  ...staffAccess,
  clinicManagerOnlyMiddleware,
  validateClinicStaffIdParam,
  deactivate
);
router.delete(
  '/:clinicStaffId',
  ...staffAccess,
  clinicManagerOnlyMiddleware,
  validateClinicStaffIdParam,
  remove
);

export default router;
