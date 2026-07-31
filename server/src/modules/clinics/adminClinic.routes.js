import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import { pending, getByIdAdmin, approve, reject, suspend, reactivate } from './clinic.controller.js';
import { validateClinicIdParam, validateRejectInput } from './clinic.validator.js';

const router = Router();

router.use(authMiddleware, authorizeRoles(ROLES.ADMIN));

router.get('/pending', pending);
router.get('/:clinicId', validateClinicIdParam, getByIdAdmin);
router.patch('/:clinicId/approve', validateClinicIdParam, approve);
router.patch('/:clinicId/reject', validateClinicIdParam, validateRejectInput, reject);
router.patch('/:clinicId/suspend', validateClinicIdParam, suspend);
router.patch('/:clinicId/reactivate', validateClinicIdParam, reactivate);

export default router;
