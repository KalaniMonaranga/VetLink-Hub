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
  rescheduleByOwner,
  cancelByOwner,
  listForClinic,
  getForClinic,
  confirm,
  reject,
  assignVeterinarian,
  rescheduleByClinic,
  cancelByClinic,
  complete,
  noShow,
} from './appointment.controller.js';
import {
  validateAppointmentCreateInput,
  validateRescheduleInput,
  validateCancelInput,
  validateRejectInput,
  validateAssignVeterinarianInput,
  validateAppointmentIdParam,
} from './appointment.validator.js';
import { marketplaceBookingRateLimiter } from '../../middleware/rateLimitMiddleware.js';

const ownerAccess = [authMiddleware, authorizeRoles(ROLES.OWNER)];

export const petAppointmentRouter = Router({ mergeParams: true });

petAppointmentRouter.post(
  '/',
  ...ownerAccess,
  marketplaceBookingRateLimiter,
  validateAppointmentCreateInput,
  create
);

export const appointmentRouter = Router();

appointmentRouter.get('/', ...ownerAccess, listMine);
appointmentRouter.get('/:appointmentId', ...ownerAccess, validateAppointmentIdParam, getMine);
appointmentRouter.patch(
  '/:appointmentId/reschedule',
  ...ownerAccess,
  validateAppointmentIdParam,
  validateRescheduleInput,
  rescheduleByOwner
);
appointmentRouter.patch(
  '/:appointmentId/cancel',
  ...ownerAccess,
  validateAppointmentIdParam,
  validateCancelInput,
  cancelByOwner
);

const clinicAccess = [
  authMiddleware,
  authorizeRoles(ROLES.VETERINARIAN),
  approvedVeterinarianMiddleware,
  clinicStaffMiddleware,
  approvedClinicMiddleware,
];

export const clinicAppointmentRouter = Router({ mergeParams: true });

clinicAppointmentRouter.get('/', ...clinicAccess, listForClinic);
clinicAppointmentRouter.get('/:appointmentId', ...clinicAccess, validateAppointmentIdParam, getForClinic);
clinicAppointmentRouter.patch(
  '/:appointmentId/confirm',
  ...clinicAccess,
  validateAppointmentIdParam,
  confirm
);
clinicAppointmentRouter.patch(
  '/:appointmentId/reject',
  ...clinicAccess,
  validateAppointmentIdParam,
  validateRejectInput,
  reject
);
clinicAppointmentRouter.patch(
  '/:appointmentId/assign-veterinarian',
  ...clinicAccess,
  validateAppointmentIdParam,
  validateAssignVeterinarianInput,
  assignVeterinarian
);
clinicAppointmentRouter.patch(
  '/:appointmentId/reschedule',
  ...clinicAccess,
  validateAppointmentIdParam,
  validateRescheduleInput,
  rescheduleByClinic
);
clinicAppointmentRouter.patch(
  '/:appointmentId/cancel',
  ...clinicAccess,
  validateAppointmentIdParam,
  validateCancelInput,
  cancelByClinic
);
clinicAppointmentRouter.patch(
  '/:appointmentId/complete',
  ...clinicAccess,
  validateAppointmentIdParam,
  complete
);
clinicAppointmentRouter.patch(
  '/:appointmentId/no-show',
  ...clinicAccess,
  validateAppointmentIdParam,
  noShow
);

export default appointmentRouter;
