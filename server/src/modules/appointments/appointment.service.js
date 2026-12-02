import mongoose from 'mongoose';
import { Appointment } from './appointment.model.js';
import { Pet } from '../pets/pet.model.js';
import { Clinic } from '../clinics/clinic.model.js';
import { User } from '../users/user.model.js';
import { Veterinarian } from '../veterinarians/veterinarian.model.js';
import { ClinicStaff } from '../clinic-staff/clinicStaff.model.js';
import { ApiError } from '../../core/ApiError.js';
import { createBookingKey } from '../../shared/helpers/createBookingKey.js';
import { generateAvailableSlots } from '../clinic-availability/availabilityGeneration.service.js';
import { createNotificationIfNotDuplicate } from '../notifications/notification.service.js';
import { publishToAdmin, publishToClinic } from '../../realtime/realtimePublisher.js';
import { SOCKET_EVENTS } from '../../realtime/eventNames.js';
import { sendTransactionalEmailSafely } from '../email/sendTransactionalEmailSafely.js';
import { EMAIL_TEMPLATE_NAMES } from '../email/email.constants.js';
import { buildAppointmentCreatedEmail } from '../email/templates/appointmentCreatedEmailTemplate.js';
import { buildAppointmentStatusEmail } from '../email/templates/appointmentStatusEmailTemplate.js';
import { env } from '../../config/environment.js';
import {
  APPOINTMENT_STATUS,
  ALLOWED_APPOINTMENT_TRANSITIONS,
  OWNER_RESCHEDULABLE_STATUSES,
  OWNER_CANCELLABLE_STATUSES,
  CLINIC_RESCHEDULABLE_STATUSES,
  CLINIC_CANCELLABLE_STATUSES,
} from '../../shared/constants/appointmentStatuses.js';
import { CLINIC_VERIFICATION_STATUS, CLINIC_STAFF_STATUS } from '../../shared/constants/clinicStatuses.js';
import { VERIFICATION_STATUS } from '../../shared/constants/verificationStatuses.js';

const assertTransition = (currentStatus, nextStatus) => {
  const allowed = ALLOWED_APPOINTMENT_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    throw ApiError.badRequest(`Invalid state transition from "${currentStatus}" to "${nextStatus}"`);
  }
};

const findOwnedActivePet = async (petId, ownerId) => {
  const pet = await Pet.findOne({ petId, owner: ownerId, isActive: true });
  if (!pet) {
    throw ApiError.notFound('Pet not found');
  }
  return pet;
};

const findApprovedClinic = async (clinicId) => {
  const clinic = await Clinic.findOne({ clinicId });
  if (!clinic) {
    throw ApiError.notFound('Clinic not found');
  }
  if (clinic.verificationStatus !== CLINIC_VERIFICATION_STATUS.APPROVED || !clinic.isActive) {
    throw ApiError.badRequest('This clinic is not currently accepting appointment bookings');
  }
  return clinic;
};

const resolveVeterinarianForBooking = async (clinic, veterinarianId) => {
  if (!veterinarianId) {
    return { veterinarian: undefined, veterinarianProfile: undefined };
  }

  const veterinarianProfile = await Veterinarian.findOne({ veterinarianId });
  if (!veterinarianProfile || veterinarianProfile.verificationStatus !== VERIFICATION_STATUS.APPROVED) {
    throw ApiError.badRequest('The requested veterinarian is not approved');
  }

  const membership = await ClinicStaff.findOne({
    clinic: clinic._id,
    veterinarian: veterinarianProfile.user,
    status: CLINIC_STAFF_STATUS.ACTIVE,
  });
  if (!membership) {
    throw ApiError.badRequest('The requested veterinarian is not active staff at this clinic');
  }

  return { veterinarian: veterinarianProfile.user, veterinarianProfile: veterinarianProfile._id };
};

const findAppointmentOrThrow = async (appointmentId) => {
  const appointment = await Appointment.findOne({ appointmentId });
  if (!appointment) {
    throw ApiError.notFound('Appointment not found');
  }
  return appointment;
};

const notifyAppointmentEvent = async ({ recipient, type, title, message, relatedPet, appointmentId }) => {
  return createNotificationIfNotDuplicate({
    recipient,
    type,
    title,
    message,
    relatedPet,
    relatedEntityType: 'appointment',
    relatedEntityId: appointmentId,
    scheduledFor: new Date(),
  });
};

const emailAppointmentCreated = async ({ recipientUserId, appointment, petName, clinicName }) => {
  const recipient = await User.findById(recipientUserId);
  if (!recipient?.email) return;

  const { subject, html, text } = buildAppointmentCreatedEmail({
    appointmentId: appointment.appointmentId,
    petName,
    clinicName,
    service: appointment.service,
    scheduledStart: appointment.scheduledStart,
    actionUrl: `${env.clientUrl}/appointments/${appointment.appointmentId}`,
  });

  await sendTransactionalEmailSafely({
    to: recipient.email,
    subject,
    html,
    text,
    templateName: EMAIL_TEMPLATE_NAMES.APPOINTMENT_CREATED,
    metadata: { appointmentId: appointment.appointmentId },
  });
};

const emailAppointmentStatus = async ({ recipientUserId, appointment, statusLabel, statusMessage }) => {
  const recipient = await User.findById(recipientUserId);
  if (!recipient?.email) return;

  const { subject, html, text } = buildAppointmentStatusEmail({
    appointmentId: appointment.appointmentId,
    petName: appointment.petSnapshot?.name,
    clinicName: appointment.clinicSnapshot?.name,
    statusLabel,
    statusMessage,
    scheduledStart: appointment.scheduledStart,
    actionUrl: `${env.clientUrl}/appointments/${appointment.appointmentId}`,
  });

  await sendTransactionalEmailSafely({
    to: recipient.email,
    subject,
    html,
    text,
    templateName: EMAIL_TEMPLATE_NAMES.APPOINTMENT_STATUS,
    metadata: { appointmentId: appointment.appointmentId, statusLabel },
  });
};

const broadcastAppointmentUpdate = (appointment, eventName) => {
  const summary = {
    appointmentId: appointment.appointmentId,
    status: appointment.status,
    scheduledStart: appointment.scheduledStart,
    updatedAt: appointment.updatedAt,
  };
  publishToClinic(appointment.clinic, eventName, summary);
  publishToAdmin(eventName, summary);
};

const findClinicManagerUserId = async (clinicMongoId) => {
  const manager = await ClinicStaff.findOne({
    clinic: clinicMongoId,
    staffRole: 'manager',
    status: CLINIC_STAFF_STATUS.ACTIVE,
  });
  return manager?.veterinarian || null;
};

export const createAppointment = async (ownerId, petId, data) => {
  const pet = await findOwnedActivePet(petId, ownerId);
  const clinic = await findApprovedClinic(data.clinicId);

  if (!clinic.services.includes(data.service)) {
    throw ApiError.badRequest('The requested service is not supported by this clinic');
  }

  const { veterinarian, veterinarianProfile } = await resolveVeterinarianForBooking(clinic, data.veterinarianId);

  const scheduledStart = new Date(data.scheduledStart);

  // generateAvailableSlots buckets slots by UTC calendar day, but slots
  // themselves are generated from the clinic's local-timezone business
  // hours (see timeSlotHelper.js). A UTC calendar day therefore does not
  // line up with the local day a given slot belongs to, so querying only
  // the single UTC day containing scheduledStart can miss it entirely
  // depending on the time of day. Querying a day on each side is a safe,
  // fixed-size widening that covers any realistic timezone offset while
  // still requiring an exact timestamp match below.
  const availableSlots = await generateAvailableSlots(clinic, {
    startDate: new Date(scheduledStart.getTime() - 24 * 60 * 60 * 1000),
    endDate: new Date(scheduledStart.getTime() + 24 * 60 * 60 * 1000),
    service: data.service,
    veterinarianId: data.veterinarianId,
  });

  const matchingSlot = availableSlots.find(
    (slot) => new Date(slot.startAt).getTime() === scheduledStart.getTime()
  );

  if (!matchingSlot) {
    throw ApiError.badRequest('The requested time is not an available slot for this clinic');
  }

  const scheduledEnd = new Date(matchingSlot.endAt);

  const bookingKey = createBookingKey({
    clinicId: clinic.clinicId,
    veterinarianId: data.veterinarianId,
    service: data.service,
    scheduledStart,
  });

  const ownerAccount = await User.findById(ownerId);
  const veterinarianAccount = veterinarian ? await User.findById(veterinarian) : null;

  const session = await mongoose.startSession();
  let appointment;

  try {
    await session.withTransaction(async () => {
      const existingBlocking = await Appointment.findOne({ bookingKey, isSlotBlocking: true }).session(session);
      if (existingBlocking) {
        throw ApiError.conflict('This time slot has just been booked. Please choose another slot.');
      }

      const [created] = await Appointment.create(
        [
          {
            owner: ownerId,
            pet: pet._id,
            clinic: clinic._id,
            veterinarian,
            veterinarianProfile,
            service: data.service,
            scheduledStart,
            scheduledEnd,
            bookingKey,
            ownerMessage: data.ownerMessage,
            status: APPOINTMENT_STATUS.REQUESTED,
            ownerSnapshot: {
              firstName: ownerAccount?.firstName,
              lastName: ownerAccount?.lastName,
              phone: ownerAccount?.phone,
            },
            petSnapshot: {
              petId: pet.petId,
              name: pet.name,
              species: pet.species,
              breed: pet.breed,
              sex: pet.sex,
            },
            clinicSnapshot: {
              clinicId: clinic.clinicId,
              name: clinic.name,
              phone: clinic.phone,
              address: clinic.address,
            },
            veterinarianSnapshot: veterinarianAccount
              ? {
                  veterinarianId: data.veterinarianId,
                  firstName: veterinarianAccount.firstName,
                  lastName: veterinarianAccount.lastName,
                  doctorRegistrationNumber: undefined,
                }
              : undefined,
          },
        ],
        { session }
      );

      appointment = created;
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw ApiError.conflict('This time slot has just been booked. Please choose another slot.');
    }
    throw error;
  } finally {
    await session.endSession();
  }

  await notifyAppointmentEvent({
    recipient: ownerId,
    type: 'appointment_requested',
    title: 'Appointment requested',
    message: `Your appointment request for ${pet.name} at ${clinic.name} has been submitted.`,
    relatedPet: pet._id,
    appointmentId: appointment.appointmentId,
  });
  await emailAppointmentCreated({
    recipientUserId: ownerId,
    appointment,
    petName: pet.name,
    clinicName: clinic.name,
  });

  const notifyTargetUserId = veterinarian || (await findClinicManagerUserId(clinic._id));
  if (notifyTargetUserId) {
    await notifyAppointmentEvent({
      recipient: notifyTargetUserId,
      type: 'appointment_requested',
      title: 'New appointment request',
      message: `A new appointment request has been submitted for ${clinic.name}.`,
      relatedPet: pet._id,
      appointmentId: appointment.appointmentId,
    });
    await emailAppointmentCreated({
      recipientUserId: notifyTargetUserId,
      appointment,
      petName: pet.name,
      clinicName: clinic.name,
    });
  }

  publishToAdmin(SOCKET_EVENTS.APPOINTMENT_CREATED, {
    appointmentId: appointment.appointmentId,
    status: appointment.status,
    createdAt: appointment.createdAt,
  });

  return appointment;
};

export const listMyAppointments = async (ownerId) => {
  return Appointment.find({ owner: ownerId }).sort({ scheduledStart: -1 });
};

export const getMyAppointmentById = async (ownerId, appointmentId) => {
  const appointment = await findAppointmentOrThrow(appointmentId);

  if (String(appointment.owner) !== String(ownerId)) {
    throw ApiError.notFound('Appointment not found');
  }

  return appointment;
};

export const rescheduleAppointmentByOwner = async (ownerId, appointmentId, { scheduledStart, reason }) => {
  return rescheduleAppointment({
    appointmentId,
    scheduledStart,
    reason,
    actorId: ownerId,
    actorRole: 'owner',
    ownershipCheck: (appointment) => String(appointment.owner) === String(ownerId),
    allowedStatuses: OWNER_RESCHEDULABLE_STATUSES,
  });
};

export const rescheduleAppointmentByClinic = async (clinic, appointmentId, actorUserId, { scheduledStart, reason }) => {
  return rescheduleAppointment({
    appointmentId,
    scheduledStart,
    reason,
    actorId: actorUserId,
    actorRole: 'veterinarian',
    ownershipCheck: (appointment) => String(appointment.clinic) === String(clinic._id),
    allowedStatuses: CLINIC_RESCHEDULABLE_STATUSES,
  });
};

const rescheduleAppointment = async ({
  appointmentId,
  scheduledStart,
  reason,
  actorId,
  actorRole,
  ownershipCheck,
  allowedStatuses,
}) => {
  const newStart = new Date(scheduledStart);

  const session = await mongoose.startSession();
  let appointment;

  try {
    await session.withTransaction(async () => {
      const found = await Appointment.findOne({ appointmentId }).session(session);

      if (!found || !ownershipCheck(found)) {
        throw ApiError.notFound('Appointment not found');
      }

      if (!allowedStatuses.includes(found.status)) {
        throw ApiError.badRequest(`Cannot reschedule an appointment with status "${found.status}"`);
      }

      if (found.scheduledStart <= new Date()) {
        throw ApiError.badRequest('Cannot reschedule an appointment that has already started');
      }

      const clinic = await Clinic.findById(found.clinic).session(session);

      const veterinarianBusinessId = found.veterinarianSnapshot?.veterinarianId;

      // See the identical comment in createAppointment above: widen by a
      // day on each side to safely cover the local-timezone/UTC boundary
      // mismatch in generateAvailableSlots' day bucketing.
      const availableSlots = await generateAvailableSlots(clinic, {
        startDate: new Date(newStart.getTime() - 24 * 60 * 60 * 1000),
        endDate: new Date(newStart.getTime() + 24 * 60 * 60 * 1000),
        service: found.service,
        veterinarianId: veterinarianBusinessId,
      });

      const matchingSlot = availableSlots.find(
        (slot) => new Date(slot.startAt).getTime() === newStart.getTime()
      );

      if (!matchingSlot) {
        throw ApiError.badRequest('The requested time is not an available slot for this clinic');
      }

      const newEnd = new Date(matchingSlot.endAt);

      const newBookingKey = createBookingKey({
        clinicId: clinic.clinicId,
        veterinarianId: veterinarianBusinessId,
        service: found.service,
        scheduledStart: newStart,
      });

      const existingBlocking = await Appointment.findOne({
        bookingKey: newBookingKey,
        isSlotBlocking: true,
        _id: { $ne: found._id },
      }).session(session);

      if (existingBlocking) {
        throw ApiError.conflict('This time slot has just been booked. Please choose another slot.');
      }

      found.rescheduleHistory.push({
        previousStart: found.scheduledStart,
        previousEnd: found.scheduledEnd,
        newStart,
        newEnd,
        changedBy: actorId,
        changedByRole: actorRole,
        reason,
        changedAt: new Date(),
      });

      found.scheduledStart = newStart;
      found.scheduledEnd = newEnd;
      found.bookingKey = newBookingKey;
      found.isSlotBlocking = true;

      await found.save({ session });
      appointment = found;
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw ApiError.conflict('This time slot has just been booked. Please choose another slot.');
    }
    throw error;
  } finally {
    await session.endSession();
  }

  await notifyAppointmentEvent({
    recipient: appointment.owner,
    type: 'appointment_rescheduled',
    title: 'Appointment rescheduled',
    message: `Your appointment has been rescheduled to ${newStart.toISOString()}.`,
    relatedPet: appointment.pet,
    appointmentId: appointment.appointmentId,
  });
  await emailAppointmentStatus({
    recipientUserId: appointment.owner,
    appointment,
    statusLabel: 'rescheduled',
    statusMessage: `Your appointment has been rescheduled to ${newStart.toUTCString()}.`,
  });

  broadcastAppointmentUpdate(appointment, SOCKET_EVENTS.APPOINTMENT_UPDATED);

  return appointment;
};

export const cancelAppointmentByOwner = async (ownerId, appointmentId, cancellationReason) => {
  return cancelAppointment({
    appointmentId,
    cancellationReason,
    actorId: ownerId,
    status: APPOINTMENT_STATUS.CANCELLED_BY_OWNER,
    ownershipCheck: (appointment) => String(appointment.owner) === String(ownerId),
    allowedStatuses: OWNER_CANCELLABLE_STATUSES,
  });
};

export const cancelAppointmentByClinic = async (clinic, appointmentId, actorUserId, cancellationReason) => {
  return cancelAppointment({
    appointmentId,
    cancellationReason,
    actorId: actorUserId,
    status: APPOINTMENT_STATUS.CANCELLED_BY_CLINIC,
    ownershipCheck: (appointment) => String(appointment.clinic) === String(clinic._id),
    allowedStatuses: CLINIC_CANCELLABLE_STATUSES,
  });
};

const cancelAppointment = async ({ appointmentId, cancellationReason, actorId, status, ownershipCheck, allowedStatuses }) => {
  const session = await mongoose.startSession();
  let appointment;

  try {
    await session.withTransaction(async () => {
      const found = await Appointment.findOne({ appointmentId }).session(session);

      if (!found || !ownershipCheck(found)) {
        throw ApiError.notFound('Appointment not found');
      }

      assertTransition(found.status, status);

      if (!allowedStatuses.includes(found.status)) {
        throw ApiError.badRequest(`Cannot cancel an appointment with status "${found.status}"`);
      }

      found.status = status;
      found.cancelledAt = new Date();
      found.cancelledBy = actorId;
      found.cancellationReason = cancellationReason;
      found.isSlotBlocking = false;

      await found.save({ session });
      appointment = found;
    });
  } finally {
    await session.endSession();
  }

  await notifyAppointmentEvent({
    recipient: appointment.owner,
    type: 'appointment_cancelled',
    title: 'Appointment cancelled',
    message: `Your appointment has been cancelled: ${cancellationReason}`,
    relatedPet: appointment.pet,
    appointmentId: appointment.appointmentId,
  });
  await emailAppointmentStatus({
    recipientUserId: appointment.owner,
    appointment,
    statusLabel: 'cancelled',
    statusMessage: `Your appointment has been cancelled: ${cancellationReason}`,
  });

  broadcastAppointmentUpdate(appointment, SOCKET_EVENTS.APPOINTMENT_CANCELLED);

  return appointment;
};

export const listAppointmentsForClinic = async (clinic, filters = {}) => {
  const query = { clinic: clinic._id };

  if (filters.petId) {
    query['petSnapshot.petId'] = filters.petId;
  }

  return Appointment.find(query).sort({ scheduledStart: -1 });
};

export const getAppointmentForClinic = async (clinic, appointmentId) => {
  const appointment = await findAppointmentOrThrow(appointmentId);

  if (String(appointment.clinic) !== String(clinic._id)) {
    throw ApiError.notFound('Appointment not found');
  }

  return appointment;
};

export const confirmAppointment = async (clinic, appointmentId, actorUserId) => {
  const session = await mongoose.startSession();
  let appointment;

  try {
    await session.withTransaction(async () => {
      const found = await Appointment.findOne({ appointmentId, clinic: clinic._id }).session(session);

      if (!found) {
        throw ApiError.notFound('Appointment not found');
      }

      assertTransition(found.status, APPOINTMENT_STATUS.CONFIRMED);

      found.status = APPOINTMENT_STATUS.CONFIRMED;
      found.confirmedAt = new Date();
      found.confirmedBy = actorUserId;

      await found.save({ session });
      appointment = found;
    });
  } finally {
    await session.endSession();
  }

  await notifyAppointmentEvent({
    recipient: appointment.owner,
    type: 'appointment_confirmed',
    title: 'Appointment confirmed',
    message: 'Your appointment has been confirmed by the clinic.',
    relatedPet: appointment.pet,
    appointmentId: appointment.appointmentId,
  });
  await emailAppointmentStatus({
    recipientUserId: appointment.owner,
    appointment,
    statusLabel: 'confirmed',
    statusMessage: 'Your appointment has been confirmed by the clinic.',
  });

  broadcastAppointmentUpdate(appointment, SOCKET_EVENTS.APPOINTMENT_CONFIRMED);

  return appointment;
};

export const rejectAppointment = async (clinic, appointmentId, actorUserId, rejectionReason) => {
  const session = await mongoose.startSession();
  let appointment;

  try {
    await session.withTransaction(async () => {
      const found = await Appointment.findOne({ appointmentId, clinic: clinic._id }).session(session);

      if (!found) {
        throw ApiError.notFound('Appointment not found');
      }

      assertTransition(found.status, APPOINTMENT_STATUS.REJECTED);

      found.status = APPOINTMENT_STATUS.REJECTED;
      found.rejectedAt = new Date();
      found.rejectedBy = actorUserId;
      found.rejectionReason = rejectionReason;
      found.isSlotBlocking = false;

      await found.save({ session });
      appointment = found;
    });
  } finally {
    await session.endSession();
  }

  await notifyAppointmentEvent({
    recipient: appointment.owner,
    type: 'appointment_rejected',
    title: 'Appointment rejected',
    message: `Your appointment request was rejected: ${rejectionReason}`,
    relatedPet: appointment.pet,
    appointmentId: appointment.appointmentId,
  });
  await emailAppointmentStatus({
    recipientUserId: appointment.owner,
    appointment,
    statusLabel: 'rejected',
    statusMessage: `Your appointment request was rejected: ${rejectionReason}`,
  });

  broadcastAppointmentUpdate(appointment, SOCKET_EVENTS.APPOINTMENT_UPDATED);

  return appointment;
};

export const assignVeterinarianToAppointment = async (clinic, appointmentId, veterinarianId) => {
  const veterinarianProfile = await Veterinarian.findOne({ veterinarianId });
  if (!veterinarianProfile || veterinarianProfile.verificationStatus !== VERIFICATION_STATUS.APPROVED) {
    throw ApiError.badRequest('The requested veterinarian is not approved');
  }

  const membership = await ClinicStaff.findOne({
    clinic: clinic._id,
    veterinarian: veterinarianProfile.user,
    status: CLINIC_STAFF_STATUS.ACTIVE,
  });
  if (!membership) {
    throw ApiError.badRequest('The requested veterinarian is not active staff at this clinic');
  }

  const appointment = await Appointment.findOne({ appointmentId, clinic: clinic._id });
  if (!appointment) {
    throw ApiError.notFound('Appointment not found');
  }

  const veterinarianAccount = await User.findById(veterinarianProfile.user);

  appointment.veterinarian = veterinarianProfile.user;
  appointment.veterinarianProfile = veterinarianProfile._id;
  appointment.veterinarianSnapshot = {
    veterinarianId: veterinarianProfile.veterinarianId,
    firstName: veterinarianAccount?.firstName,
    lastName: veterinarianAccount?.lastName,
    doctorRegistrationNumber: veterinarianProfile.doctorRegistrationNumber,
  };
  appointment.bookingKey = createBookingKey({
    clinicId: clinic.clinicId,
    veterinarianId: veterinarianProfile.veterinarianId,
    service: appointment.service,
    scheduledStart: appointment.scheduledStart,
  });

  await appointment.save();

  await notifyAppointmentEvent({
    recipient: appointment.owner,
    type: 'appointment_updated',
    title: 'Veterinarian assigned',
    message: `A veterinarian has been assigned to your appointment.`,
    relatedPet: appointment.pet,
    appointmentId: appointment.appointmentId,
  });

  await notifyAppointmentEvent({
    recipient: veterinarianProfile.user,
    type: 'appointment_updated',
    title: 'Appointment assigned to you',
    message: `You have been assigned to an appointment.`,
    relatedPet: appointment.pet,
    appointmentId: appointment.appointmentId,
  });

  broadcastAppointmentUpdate(appointment, SOCKET_EVENTS.APPOINTMENT_UPDATED);

  return appointment;
};

export const completeAppointment = async (clinic, appointmentId, actorUserId) => {
  const session = await mongoose.startSession();
  let appointment;

  try {
    await session.withTransaction(async () => {
      const found = await Appointment.findOne({ appointmentId, clinic: clinic._id }).session(session);

      if (!found) {
        throw ApiError.notFound('Appointment not found');
      }

      assertTransition(found.status, APPOINTMENT_STATUS.COMPLETED);

      found.status = APPOINTMENT_STATUS.COMPLETED;
      found.completedAt = new Date();
      found.completedBy = actorUserId;
      found.isSlotBlocking = false;

      await found.save({ session });
      appointment = found;
    });
  } finally {
    await session.endSession();
  }

  await notifyAppointmentEvent({
    recipient: appointment.owner,
    type: 'appointment_completed',
    title: 'Appointment completed',
    message: 'Your appointment has been marked as completed.',
    relatedPet: appointment.pet,
    appointmentId: appointment.appointmentId,
  });
  await emailAppointmentStatus({
    recipientUserId: appointment.owner,
    appointment,
    statusLabel: 'completed',
    statusMessage: 'Your appointment has been marked as completed.',
  });

  broadcastAppointmentUpdate(appointment, SOCKET_EVENTS.APPOINTMENT_UPDATED);

  return appointment;
};

export const markAppointmentNoShow = async (clinic, appointmentId, actorUserId) => {
  const session = await mongoose.startSession();
  let appointment;

  try {
    await session.withTransaction(async () => {
      const found = await Appointment.findOne({ appointmentId, clinic: clinic._id }).session(session);

      if (!found) {
        throw ApiError.notFound('Appointment not found');
      }

      assertTransition(found.status, APPOINTMENT_STATUS.NO_SHOW);

      if (found.scheduledStart > new Date()) {
        throw ApiError.badRequest('Cannot mark no-show before the scheduled start time has passed');
      }

      found.status = APPOINTMENT_STATUS.NO_SHOW;
      found.noShowAt = new Date();
      found.markedNoShowBy = actorUserId;
      found.isSlotBlocking = false;

      await found.save({ session });
      appointment = found;
    });
  } finally {
    await session.endSession();
  }

  await notifyAppointmentEvent({
    recipient: appointment.owner,
    type: 'appointment_no_show',
    title: 'Appointment marked as no-show',
    message: 'Your appointment was marked as a no-show by the clinic.',
    relatedPet: appointment.pet,
    appointmentId: appointment.appointmentId,
  });

  broadcastAppointmentUpdate(appointment, SOCKET_EVENTS.APPOINTMENT_UPDATED);

  return appointment;
};
