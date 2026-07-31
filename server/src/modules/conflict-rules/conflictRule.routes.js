import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import { create, list, getById, update, activate, deactivate } from './conflictRule.controller.js';
import {
  validateConflictRuleCreateInput,
  validateConflictRuleUpdateInput,
  validateConflictRuleIdParam,
} from './conflictRule.validator.js';

const router = Router();

router.use(authMiddleware, authorizeRoles(ROLES.ADMIN));

router.get('/', list);
router.post('/', validateConflictRuleCreateInput, create);
router.get('/:ruleId', validateConflictRuleIdParam, getById);
router.patch('/:ruleId', validateConflictRuleIdParam, validateConflictRuleUpdateInput, update);
router.patch('/:ruleId/activate', validateConflictRuleIdParam, activate);
router.patch('/:ruleId/deactivate', validateConflictRuleIdParam, deactivate);

export default router;
