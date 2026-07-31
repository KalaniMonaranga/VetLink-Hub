import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import { create, list, getById, update, activate, deactivate } from './drugCatalog.controller.js';
import {
  validateDrugCatalogCreateInput,
  validateDrugCatalogUpdateInput,
  validateDrugIdParam,
} from './drugCatalog.validator.js';

const router = Router();

router.use(authMiddleware, authorizeRoles(ROLES.ADMIN));

router.get('/', list);
router.post('/', validateDrugCatalogCreateInput, create);
router.get('/:drugId', validateDrugIdParam, getById);
router.patch('/:drugId', validateDrugIdParam, validateDrugCatalogUpdateInput, update);
router.patch('/:drugId/activate', validateDrugIdParam, activate);
router.patch('/:drugId/deactivate', validateDrugIdParam, deactivate);

export default router;
