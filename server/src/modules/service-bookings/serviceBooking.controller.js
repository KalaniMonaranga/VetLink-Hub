import { asyncHandler } from '../../core/asyncHandler.js';
import { ApiResponse } from '../../core/ApiResponse.js';
import { writeAuditLog } from '../../shared/helpers/writeAuditLog.js';
import {
  createServiceBooking,
  listMyServiceBookings,
  getMyServiceBookingById,
  cancelServiceBookingByOwner,
  listServiceBookingsForProvider,
  getServiceBookingForProvider,
  acceptServiceBooking,
  rejectServiceBooking,
  startServiceBooking,
  completeServiceBooking,
  cancelServiceBookingByProvider,
} from './serviceBooking.service.js';

const buildRequestContext = (req) => ({
  requestId: req.requestId,
  method: req.method,
  route: req.originalUrl,
  ipAddress: req.ip,
  userAgent: req.headers['user-agent'],
});

const logBookingAction = (req, booking, action, description) =>
  writeAuditLog({
    actor: req.user.id,
    action,
    entityType: 'service_booking',
    entityId: booking.serviceBookingId,
    entityMongoId: booking._id,
    description,
    requestContext: buildRequestContext(req),
    result: 'success',
    metadata: { status: booking.status },
  });

export const create = asyncHandler(async (req, res) => {
  const booking = await createServiceBooking(req.user.id, req.params.petId, req.sanitizedBody);
  new ApiResponse(201, { booking }, 'Service booking requested').send(res);
});

export const listMine = asyncHandler(async (req, res) => {
  const bookings = await listMyServiceBookings(req.user.id);
  new ApiResponse(200, { bookings }, 'Service bookings retrieved').send(res);
});

export const getMine = asyncHandler(async (req, res) => {
  const booking = await getMyServiceBookingById(req.user.id, req.params.serviceBookingId);
  new ApiResponse(200, { booking }, 'Service booking retrieved').send(res);
});

export const cancelByOwner = asyncHandler(async (req, res) => {
  const booking = await cancelServiceBookingByOwner(
    req.user.id,
    req.params.serviceBookingId,
    req.body.cancellationReason
  );
  new ApiResponse(200, { booking }, 'Service booking cancelled').send(res);
});

export const listForProvider = asyncHandler(async (req, res) => {
  const bookings = await listServiceBookingsForProvider(req.user.id);
  new ApiResponse(200, { bookings }, 'Service bookings retrieved').send(res);
});

export const getForProvider = asyncHandler(async (req, res) => {
  const booking = await getServiceBookingForProvider(req.user.id, req.params.serviceBookingId);
  new ApiResponse(200, { booking }, 'Service booking retrieved').send(res);
});

export const accept = asyncHandler(async (req, res) => {
  const booking = await acceptServiceBooking(req.user.id, req.params.serviceBookingId);
  await logBookingAction(req, booking, 'accept', `Accepted service booking ${booking.serviceBookingId}`);
  new ApiResponse(200, { booking }, 'Service booking accepted').send(res);
});

export const reject = asyncHandler(async (req, res) => {
  const booking = await rejectServiceBooking(req.user.id, req.params.serviceBookingId, req.body.rejectionReason);
  await logBookingAction(req, booking, 'reject', `Rejected service booking ${booking.serviceBookingId}`);
  new ApiResponse(200, { booking }, 'Service booking rejected').send(res);
});

export const start = asyncHandler(async (req, res) => {
  const booking = await startServiceBooking(req.user.id, req.params.serviceBookingId);
  await logBookingAction(req, booking, 'start', `Started service booking ${booking.serviceBookingId}`);
  new ApiResponse(200, { booking }, 'Service booking started').send(res);
});

export const complete = asyncHandler(async (req, res) => {
  const booking = await completeServiceBooking(req.user.id, req.params.serviceBookingId);
  await logBookingAction(req, booking, 'complete', `Completed service booking ${booking.serviceBookingId}`);
  new ApiResponse(200, { booking }, 'Service booking completed').send(res);
});

export const cancelByProvider = asyncHandler(async (req, res) => {
  const booking = await cancelServiceBookingByProvider(
    req.user.id,
    req.params.serviceBookingId,
    req.body.cancellationReason
  );
  await logBookingAction(req, booking, 'cancel', `Cancelled service booking ${booking.serviceBookingId}`);
  new ApiResponse(200, { booking }, 'Service booking cancelled').send(res);
});
