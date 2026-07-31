import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import { create, list, getById, update, activate, deactivate } from './vaccinationRule.controller.js';
import {
  validateVaccinationRuleCreateInput,
  validateVaccinationRuleUpdateInput,
  validateRuleIdParam,
} from './vaccinationRule.validator.js';

const router = Router();

router.use(authMiddleware, authorizeRoles(ROLES.ADMIN));

router.get('/', list);
router.post('/', validateVaccinationRuleCreateInput, create);
router.get('/:ruleId', validateRuleIdParam, getById);
router.patch('/:ruleId', validateRuleIdParam, validateVaccinationRuleUpdateInput, update);
router.patch('/:ruleId/activate', validateRuleIdParam, activate);
router.patch('/:ruleId/deactivate', validateRuleIdParam, deactivate);

export default router;
