import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { approvedVeterinarianMiddleware } from '../../middleware/approvedVeterinarianMiddleware.js';
import { clinicStaffMiddleware } from '../../middleware/clinicStaffMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import {
  create,
  listMine,
  manage,
  update,
  submit,
  nearby,
  getPublicById,
} from './clinic.controller.js';
import {
  validateClinicCreateInput,
  validateClinicUpdateInput,
  validateClinicIdParam,
  validateNearbySearchQuery,
} from './clinic.validator.js';
import clinicStaffRoutes from '../clinic-staff/clinicStaff.routes.js';

const router = Router();

const veterinarianAccess = [
  authMiddleware,
  authorizeRoles(ROLES.VETERINARIAN),
  approvedVeterinarianMiddleware,
];

const clinicManagementAccess = [...veterinarianAccess, clinicStaffMiddleware];

router.get('/nearby', validateNearbySearchQuery, nearby);
router.get('/me', ...veterinarianAccess, listMine);

router.post('/', ...veterinarianAccess, validateClinicCreateInput, create);

router.use('/:clinicId/staff', clinicStaffRoutes);

router.get('/:clinicId/manage', ...clinicManagementAccess, validateClinicIdParam, manage);
router.patch('/:clinicId', ...clinicManagementAccess, validateClinicIdParam, validateClinicUpdateInput, update);
router.post('/:clinicId/submit', ...clinicManagementAccess, validateClinicIdParam, submit);

router.get('/:clinicId', validateClinicIdParam, getPublicById);

export default router;
