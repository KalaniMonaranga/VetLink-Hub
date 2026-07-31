import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { approvedVeterinarianMiddleware } from '../../middleware/approvedVeterinarianMiddleware.js';
import { clinicStaffMiddleware } from '../../middleware/clinicStaffMiddleware.js';
import { approvedClinicMiddleware } from '../../middleware/approvedClinicMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import { create, list, getById, update, remove } from './availabilityRule.controller.js';
import {
  validateAvailabilityRuleCreateInput,
  validateAvailabilityRuleUpdateInput,
  validateAvailabilityRuleIdParam,
} from './availabilityRule.validator.js';

const router = Router({ mergeParams: true });

router.use(
  authMiddleware,
  authorizeRoles(ROLES.VETERINARIAN),
  approvedVeterinarianMiddleware,
  clinicStaffMiddleware,
  approvedClinicMiddleware
);

router.get('/', list);
router.post('/', validateAvailabilityRuleCreateInput, create);
router.get('/:availabilityRuleId', validateAvailabilityRuleIdParam, getById);
router.patch('/:availabilityRuleId', validateAvailabilityRuleIdParam, validateAvailabilityRuleUpdateInput, update);
router.delete('/:availabilityRuleId', validateAvailabilityRuleIdParam, remove);

export default router;
