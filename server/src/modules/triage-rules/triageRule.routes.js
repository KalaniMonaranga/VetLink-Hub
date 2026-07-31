import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import { create, list, getById, update, activate, deactivate, versions } from './triageRule.controller.js';
import {
  validateTriageRuleCreateInput,
  validateTriageRuleUpdateInput,
  validateTriageRuleIdParam,
} from './triageRule.validator.js';

const router = Router();

router.use(authMiddleware, authorizeRoles(ROLES.ADMIN));

router.get('/', list);
router.post('/', validateTriageRuleCreateInput, create);
router.get('/:ruleId', validateTriageRuleIdParam, getById);
router.get('/:ruleId/versions', validateTriageRuleIdParam, versions);
router.patch('/:ruleId', validateTriageRuleIdParam, validateTriageRuleUpdateInput, update);
router.patch('/:ruleId/activate', validateTriageRuleIdParam, activate);
router.patch('/:ruleId/deactivate', validateTriageRuleIdParam, deactivate);

export default router;
