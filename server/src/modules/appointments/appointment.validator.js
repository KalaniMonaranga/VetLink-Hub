import { ApiError } from '../../core/ApiError.js';
import { APPOINTMENT_SERVICE_VALUES } from '../../shared/constants/appointmentServices.js';

const PROTECTED_FIELDS = [
  'appointmentId',
  'owner',
  'pet',
  'clinic',
  'ownerSnapshot',
  'petSnapshot',
  'clinicSnapshot',
  'veterinarianSnapshot',
  'bookingKey',
  'isSlotBlocking',
  'status',
  'confirmedAt',
  'confirmedBy',
  'rejectedAt',
  'rejectedBy',
  'rescheduleHistory',
  'cancelledAt',
  'cancelledBy',
  'completedAt',
  'completedBy',
  'noShowAt',
  'markedNoShowBy',
  'reminderNotificationIds',
  'createdAt',
  'updatedAt',
  'isActive',
  '_id',
  '__v',
];

const VETERINARIAN_ID_REGEX = /^VET-\d{6}$/;
const CLINIC_ID_REGEX = /^CLI-\d{6}$/;

export const validateAppointmentCreateInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  const attempted = PROTECTED_FIELDS.filter((field) => field in body);
  if (attempted.length > 0) {
    return next(
      ApiError.forbidden(`The following fields cannot be set directly: ${attempted.join(', ')}`)
    );
  }

  if (!body.clinicId || !CLINIC_ID_REGEX.test(body.clinicId)) {
    errors.push('A valid clinicId is required (format: CLI-000000)');
  }

  if (body.veterinarianId && !VETERINARIAN_ID_REGEX.test(body.veterinarianId)) {
    errors.push('veterinarianId must be in the format VET-000000');
  }

  if (!body.service || !APPOINTMENT_SERVICE_VALUES.includes(body.service)) {
    errors.push(`service must be one of: ${APPOINTMENT_SERVICE_VALUES.join(', ')}`);
  }

  if (!body.scheduledStart || Number.isNaN(new Date(body.scheduledStart).getTime())) {
    errors.push('A valid scheduledStart is required');
  } else if (new Date(body.scheduledStart) <= new Date()) {
    errors.push('scheduledStart must be in the future');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Appointment validation failed', errors));
  }

  req.sanitizedBody = {
    clinicId: body.clinicId,
    veterinarianId: body.veterinarianId,
    service: body.service,
    scheduledStart: body.scheduledStart,
    ownerMessage: body.ownerMessage,
  };

  next();
};

export const validateRescheduleInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  if (!body.scheduledStart || Number.isNaN(new Date(body.scheduledStart).getTime())) {
    errors.push('A valid scheduledStart is required');
  } else if (new Date(body.scheduledStart) <= new Date()) {
    errors.push('scheduledStart must be in the future');
  }

  if (!body.reason || !body.reason.trim()) {
    errors.push('A reason is required for rescheduling');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Reschedule validation failed', errors));
  }

  next();
};

export const validateCancelInput = (req, res, next) => {
  const { cancellationReason } = req.body || {};

  if (!cancellationReason || !cancellationReason.trim()) {
    return next(ApiError.badRequest('A cancellationReason is required'));
  }

  next();
};

export const validateRejectInput = (req, res, next) => {
  const { rejectionReason } = req.body || {};

  if (!rejectionReason || !rejectionReason.trim()) {
    return next(ApiError.badRequest('A rejectionReason is required'));
  }

  next();
};

export const validateAssignVeterinarianInput = (req, res, next) => {
  const { veterinarianId } = req.body || {};

  if (!veterinarianId || !VETERINARIAN_ID_REGEX.test(veterinarianId)) {
    return next(ApiError.badRequest('A valid veterinarianId is required (format: VET-000000)'));
  }

  next();
};

export const validateAppointmentIdParam = (req, res, next) => {
  const { appointmentId } = req.params;

  if (!appointmentId || typeof appointmentId !== 'string') {
    return next(ApiError.badRequest('A valid appointmentId is required'));
  }

  next();
};
