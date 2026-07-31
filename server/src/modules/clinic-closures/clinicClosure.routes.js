import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { approvedVeterinarianMiddleware } from '../../middleware/approvedVeterinarianMiddleware.js';
import { clinicStaffMiddleware } from '../../middleware/clinicStaffMiddleware.js';
import { approvedClinicMiddleware } from '../../middleware/approvedClinicMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import { create, list, update, remove } from './clinicClosure.controller.js';
import {
  validateClosureCreateInput,
  validateClosureUpdateInput,
  validateClosureIdParam,
} from './clinicClosure.validator.js';

const router = Router({ mergeParams: true });

router.use(
  authMiddleware,
  authorizeRoles(ROLES.VETERINARIAN),
  approvedVeterinarianMiddleware,
  clinicStaffMiddleware,
  approvedClinicMiddleware
);

router.get('/', list);
router.post('/', validateClosureCreateInput, create);
router.patch('/:closureId', validateClosureIdParam, validateClosureUpdateInput, update);
router.delete('/:closureId', validateClosureIdParam, remove);

export default router;
