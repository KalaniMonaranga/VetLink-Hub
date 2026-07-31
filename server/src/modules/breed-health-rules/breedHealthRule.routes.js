import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import { create, list, getById, update, activate, deactivate } from './breedHealthRule.controller.js';
import {
  validateBreedHealthRuleCreateInput,
  validateBreedHealthRuleUpdateInput,
  validateBreedRuleIdParam,
} from './breedHealthRule.validator.js';

const router = Router();

router.use(authMiddleware, authorizeRoles(ROLES.ADMIN));

router.get('/', list);
router.post('/', validateBreedHealthRuleCreateInput, create);
router.get('/:ruleId', validateBreedRuleIdParam, getById);
router.patch('/:ruleId', validateBreedRuleIdParam, validateBreedHealthRuleUpdateInput, update);
router.patch('/:ruleId/activate', validateBreedRuleIdParam, activate);
router.patch('/:ruleId/deactivate', validateBreedRuleIdParam, deactivate);

export default router;
