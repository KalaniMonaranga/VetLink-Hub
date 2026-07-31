import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { approvedVeterinarianMiddleware } from '../../middleware/approvedVeterinarianMiddleware.js';
import { clinicStaffMiddleware } from '../../middleware/clinicStaffMiddleware.js';
import { approvedClinicMiddleware } from '../../middleware/approvedClinicMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import {
  create,
  listMine,
  getMine,
  match,
  selectClinic,
  cancel,
  listForClinic,
  getForClinic,
  accept,
  reject,
  enRoute,
  arrived,
  complete,
} from './emergencyRequest.controller.js';
import {
  validateEmergencyRequestCreateInput,
  validateSelectClinicInput,
  validateCancelInput,
  validateEmergencyRequestIdParam,
} from './emergencyRequest.validator.js';
import { emergencyRequestRateLimiter } from '../../middleware/rateLimitMiddleware.js';

const ownerAccess = [authMiddleware, authorizeRoles(ROLES.OWNER)];

export const petEmergencyRequestRouter = Router({ mergeParams: true });

petEmergencyRequestRouter.post(
  '/',
  ...ownerAccess,
  emergencyRequestRateLimiter,
  validateEmergencyRequestCreateInput,
  create
);

export const emergencyRequestRouter = Router();

emergencyRequestRouter.get('/', ...ownerAccess, listMine);
emergencyRequestRouter.get('/:emergencyRequestId', ...ownerAccess, validateEmergencyRequestIdParam, getMine);
emergencyRequestRouter.post('/:emergencyRequestId/match', ...ownerAccess, validateEmergencyRequestIdParam, match);
emergencyRequestRouter.patch(
  '/:emergencyRequestId/select-clinic',
  ...ownerAccess,
  validateEmergencyRequestIdParam,
  validateSelectClinicInput,
  selectClinic
);
emergencyRequestRouter.patch(
  '/:emergencyRequestId/cancel',
  ...ownerAccess,
  validateEmergencyRequestIdParam,
  validateCancelInput,
  cancel
);

const clinicEmergencyAccess = [
  authMiddleware,
  authorizeRoles(ROLES.VETERINARIAN),
  approvedVeterinarianMiddleware,
  clinicStaffMiddleware,
  approvedClinicMiddleware,
];

export const clinicEmergencyRequestRouter = Router({ mergeParams: true });

clinicEmergencyRequestRouter.get('/', ...clinicEmergencyAccess, listForClinic);
clinicEmergencyRequestRouter.get(
  '/:emergencyRequestId',
  ...clinicEmergencyAccess,
  validateEmergencyRequestIdParam,
  getForClinic
);
clinicEmergencyRequestRouter.patch(
  '/:emergencyRequestId/accept',
  ...clinicEmergencyAccess,
  validateEmergencyRequestIdParam,
  accept
);
clinicEmergencyRequestRouter.patch(
  '/:emergencyRequestId/reject',
  ...clinicEmergencyAccess,
  validateEmergencyRequestIdParam,
  reject
);
clinicEmergencyRequestRouter.patch(
  '/:emergencyRequestId/en-route',
  ...clinicEmergencyAccess,
  validateEmergencyRequestIdParam,
  enRoute
);
clinicEmergencyRequestRouter.patch(
  '/:emergencyRequestId/arrived',
  ...clinicEmergencyAccess,
  validateEmergencyRequestIdParam,
  arrived
);
clinicEmergencyRequestRouter.patch(
  '/:emergencyRequestId/complete',
  ...clinicEmergencyAccess,
  validateEmergencyRequestIdParam,
  complete
);

export default emergencyRequestRouter;
