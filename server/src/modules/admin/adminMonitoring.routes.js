import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import {
  listAppointments,
  getAppointment,
  listEmergencies,
  getEmergency,
  listClinics,
  getClinic,
  listServiceBookings,
  getServiceBooking,
  listAdoptionApplications,
  getAdoptionApplication,
} from './adminMonitoring.controller.js';
import {
  validateAdminAppointmentQuery,
  validateAppointmentIdParam,
  validateAdminEmergencyQuery,
  validateEmergencyIdParam,
  validateAdminClinicQuery,
  validateClinicIdParam,
  validateAdminServiceBookingQuery,
  validateServiceBookingIdParam,
  validateAdminAdoptionApplicationQuery,
  validateAdoptionApplicationIdParam,
} from './adminMonitoring.validator.js';

const adminAccess = [authMiddleware, authorizeRoles(ROLES.ADMIN)];

export const adminAppointmentRouter = Router();
adminAppointmentRouter.get('/', ...adminAccess, validateAdminAppointmentQuery, listAppointments);
adminAppointmentRouter.get('/:appointmentId', ...adminAccess, validateAppointmentIdParam, getAppointment);

export const adminEmergencyRouter = Router();
adminEmergencyRouter.get('/', ...adminAccess, validateAdminEmergencyQuery, listEmergencies);
adminEmergencyRouter.get('/:emergencyRequestId', ...adminAccess, validateEmergencyIdParam, getEmergency);

export const adminClinicMonitoringRouter = Router();
adminClinicMonitoringRouter.get('/', ...adminAccess, validateAdminClinicQuery, listClinics);
adminClinicMonitoringRouter.get('/:clinicId', ...adminAccess, validateClinicIdParam, getClinic);

export const adminServiceBookingRouter = Router();
adminServiceBookingRouter.get('/', ...adminAccess, validateAdminServiceBookingQuery, listServiceBookings);
adminServiceBookingRouter.get(
  '/:serviceBookingId',
  ...adminAccess,
  validateServiceBookingIdParam,
  getServiceBooking
);

export const adminAdoptionApplicationRouter = Router();
adminAdoptionApplicationRouter.get(
  '/',
  ...adminAccess,
  validateAdminAdoptionApplicationQuery,
  listAdoptionApplications
);
adminAdoptionApplicationRouter.get(
  '/:adoptionApplicationId',
  ...adminAccess,
  validateAdoptionApplicationIdParam,
  getAdoptionApplication
);
