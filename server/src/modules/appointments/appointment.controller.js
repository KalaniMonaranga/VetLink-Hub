import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { writeAuditLog } from '../../shared/helpers/writeAuditLog.js';
import {
  createAppointment,
  listMyAppointments,
  getMyAppointmentById,
  rescheduleAppointmentByOwner,
  rescheduleAppointmentByClinic,
  cancelAppointmentByOwner,
  cancelAppointmentByClinic,
  listAppointmentsForClinic,
  getAppointmentForClinic,
  confirmAppointment,
  rejectAppointment,
  assignVeterinarianToAppointment,
  completeAppointment,
  markAppointmentNoShow,
} from './appointment.service.js';

const buildRequestContext = (req) => ({
  requestId: req.requestId,
  method: req.method,
  route: req.originalUrl,
  ipAddress: req.ip,
  userAgent: req.headers['user-agent'],
});

const logAppointmentAction = (req, appointment, action, description) =>
  writeAuditLog({
    actor: req.user.id,
    action,
    entityType: 'appointment',
    entityId: appointment.appointmentId,
    entityMongoId: appointment._id,
    description,
    requestContext: buildRequestContext(req),
    result: 'success',
    metadata: { status: appointment.status },
  });

export const create = asyncHandler(async (req, res) => {
  const appointment = await createAppointment(req.user.id, req.params.petId, req.sanitizedBody);
  new ApiResponse(201, { appointment }, 'Appointment requested').send(res);
});

export const listMine = asyncHandler(async (req, res) => {
  const appointments = await listMyAppointments(req.user.id);
  new ApiResponse(200, { appointments }, 'Appointments retrieved').send(res);
});

export const getMine = asyncHandler(async (req, res) => {
  const appointment = await getMyAppointmentById(req.user.id, req.params.appointmentId);
  new ApiResponse(200, { appointment }, 'Appointment retrieved').send(res);
});

export const rescheduleByOwner = asyncHandler(async (req, res) => {
  const appointment = await rescheduleAppointmentByOwner(req.user.id, req.params.appointmentId, req.body);
  new ApiResponse(200, { appointment }, 'Appointment rescheduled').send(res);
});

export const cancelByOwner = asyncHandler(async (req, res) => {
  const appointment = await cancelAppointmentByOwner(
    req.user.id,
    req.params.appointmentId,
    req.body.cancellationReason
  );
  new ApiResponse(200, { appointment }, 'Appointment cancelled').send(res);
});

export const listForClinic = asyncHandler(async (req, res) => {
  const appointments = await listAppointmentsForClinic(req.clinic, { petId: req.query.petId });
  new ApiResponse(200, { appointments }, 'Appointments retrieved').send(res);
});

export const getForClinic = asyncHandler(async (req, res) => {
  const appointment = await getAppointmentForClinic(req.clinic, req.params.appointmentId);
  new ApiResponse(200, { appointment }, 'Appointment retrieved').send(res);
});

export const confirm = asyncHandler(async (req, res) => {
  const appointment = await confirmAppointment(req.clinic, req.params.appointmentId, req.user.id);
  await logAppointmentAction(req, appointment, 'approve', `Confirmed appointment ${appointment.appointmentId}`);
  new ApiResponse(200, { appointment }, 'Appointment confirmed').send(res);
});

export const reject = asyncHandler(async (req, res) => {
  const appointment = await rejectAppointment(
    req.clinic,
    req.params.appointmentId,
    req.user.id,
    req.body.rejectionReason
  );
  await logAppointmentAction(req, appointment, 'reject', `Rejected appointment ${appointment.appointmentId}`);
  new ApiResponse(200, { appointment }, 'Appointment rejected').send(res);
});

export const assignVeterinarian = asyncHandler(async (req, res) => {
  const appointment = await assignVeterinarianToAppointment(
    req.clinic,
    req.params.appointmentId,
    req.body.veterinarianId
  );
  await logAppointmentAction(req, appointment, 'assign', `Assigned veterinarian to appointment ${appointment.appointmentId}`);
  new ApiResponse(200, { appointment }, 'Veterinarian assigned').send(res);
});

export const rescheduleByClinic = asyncHandler(async (req, res) => {
  const appointment = await rescheduleAppointmentByClinic(
    req.clinic,
    req.params.appointmentId,
    req.user.id,
    req.body
  );
  await logAppointmentAction(req, appointment, 'reschedule', `Rescheduled appointment ${appointment.appointmentId}`);
  new ApiResponse(200, { appointment }, 'Appointment rescheduled').send(res);
});

export const cancelByClinic = asyncHandler(async (req, res) => {
  const appointment = await cancelAppointmentByClinic(
    req.clinic,
    req.params.appointmentId,
    req.user.id,
    req.body.cancellationReason
  );
  await logAppointmentAction(req, appointment, 'cancel', `Cancelled appointment ${appointment.appointmentId}`);
  new ApiResponse(200, { appointment }, 'Appointment cancelled').send(res);
});

export const complete = asyncHandler(async (req, res) => {
  const appointment = await completeAppointment(req.clinic, req.params.appointmentId, req.user.id);
  await logAppointmentAction(req, appointment, 'complete', `Completed appointment ${appointment.appointmentId}`);
  new ApiResponse(200, { appointment }, 'Appointment completed').send(res);
});

export const noShow = asyncHandler(async (req, res) => {
  const appointment = await markAppointmentNoShow(req.clinic, req.params.appointmentId, req.user.id);
  await logAppointmentAction(req, appointment, 'mark_no_show', `Marked appointment ${appointment.appointmentId} as no-show`);
  new ApiResponse(200, { appointment }, 'Appointment marked as no-show').send(res);
});
