import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import {
  listAppointmentsForAdmin,
  getAppointmentForAdmin,
  listEmergenciesForAdmin,
  getEmergencyForAdmin,
  listClinicsForAdmin,
  getClinicForAdmin,
  listServiceBookingsForAdmin,
  getServiceBookingForAdmin,
  listAdoptionApplicationsForAdmin,
  getAdoptionApplicationForAdmin,
} from './adminMonitoring.service.js';

export const listAppointments = asyncHandler(async (req, res) => {
  const result = await listAppointmentsForAdmin(req.parsedQuery);
  new ApiResponse(200, result, 'Appointments retrieved').send(res);
});

export const getAppointment = asyncHandler(async (req, res) => {
  const appointment = await getAppointmentForAdmin(req.params.appointmentId);
  new ApiResponse(200, { appointment }, 'Appointment retrieved').send(res);
});

export const listEmergencies = asyncHandler(async (req, res) => {
  const result = await listEmergenciesForAdmin(req.parsedQuery);
  new ApiResponse(200, result, 'Emergency requests retrieved').send(res);
});

export const getEmergency = asyncHandler(async (req, res) => {
  const request = await getEmergencyForAdmin(req.params.emergencyRequestId);
  new ApiResponse(200, { emergencyRequest: request }, 'Emergency request retrieved').send(res);
});

export const listClinics = asyncHandler(async (req, res) => {
  const result = await listClinicsForAdmin(req.parsedQuery);
  new ApiResponse(200, result, 'Clinics retrieved').send(res);
});

export const getClinic = asyncHandler(async (req, res) => {
  const clinic = await getClinicForAdmin(req.params.clinicId);
  new ApiResponse(200, { clinic }, 'Clinic retrieved').send(res);
});

export const listServiceBookings = asyncHandler(async (req, res) => {
  const result = await listServiceBookingsForAdmin(req.parsedQuery);
  new ApiResponse(200, result, 'Service bookings retrieved').send(res);
});

export const getServiceBooking = asyncHandler(async (req, res) => {
  const booking = await getServiceBookingForAdmin(req.params.serviceBookingId);
  new ApiResponse(200, { booking }, 'Service booking retrieved').send(res);
});

export const listAdoptionApplications = asyncHandler(async (req, res) => {
  const result = await listAdoptionApplicationsForAdmin(req.parsedQuery);
  new ApiResponse(200, result, 'Adoption applications retrieved').send(res);
});

export const getAdoptionApplication = asyncHandler(async (req, res) => {
  const application = await getAdoptionApplicationForAdmin(req.params.adoptionApplicationId);
  new ApiResponse(200, { application }, 'Adoption application retrieved').send(res);
});
