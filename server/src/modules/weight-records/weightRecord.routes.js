import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import { create, listForPet } from './weightRecord.controller.js';
import { validateWeightRecordCreateInput } from './weightRecord.validator.js';

const router = Router({ mergeParams: true });

router.use(authMiddleware, authorizeRoles(ROLES.OWNER, ROLES.VETERINARIAN));

router.post('/', validateWeightRecordCreateInput, create);
router.get('/', listForPet);

export default router;
