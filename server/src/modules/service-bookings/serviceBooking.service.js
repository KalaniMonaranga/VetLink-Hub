import mongoose from 'mongoose';
import { ServiceBooking } from './serviceBooking.model.js';
import { ServiceListing } from '../service-listings/serviceListing.model.js';
import { Pet } from '../pets/pet.model.js';
import { User } from '../users/user.model.js';
import { Provider } from '../providers/provider.model.js';
import { ApiError } from '../../core/ApiError.js';
import { createNotificationIfNotDuplicate } from '../notifications/notification.service.js';
import { publishToAdmin } from '../../realtime/realtimePublisher.js';
import { SOCKET_EVENTS } from '../../realtime/eventNames.js';
import { isWithinProviderAvailability } from '../provider-availability/providerAvailability.service.js';
import { sendTransactionalEmailSafely } from '../email/sendTransactionalEmailSafely.js';
import { EMAIL_TEMPLATE_NAMES } from '../email/email.constants.js';
import { buildServiceBookingCreatedEmail } from '../email/templates/serviceBookingCreatedEmailTemplate.js';
import { buildServiceBookingStatusEmail } from '../email/templates/serviceBookingStatusEmailTemplate.js';
import { env } from '../../config/environment.js';
import {
  SERVICE_BOOKING_STATUS,
  ALLOWED_SERVICE_BOOKING_TRANSITIONS,
  OWNER_CANCELLABLE_BOOKING_STATUSES,
  PROVIDER_CANCELLABLE_BOOKING_STATUSES,
  NON_BLOCKING_BOOKING_STATUSES,
} from '../../shared/constants/serviceBookingStatuses.js';
import { SERVICE_LISTING_STATUS } from '../../shared/constants/serviceBookingStatuses.js';
import { VERIFICATION_STATUS } from '../../shared/constants/verificationStatuses.js';

const DEFAULT_SERVICE_DURATION_MINUTES = 60;

const assertTransition = (currentStatus, nextStatus) => {
  const allowed = ALLOWED_SERVICE_BOOKING_TRANSITIONS[currentStatus] || [];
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

const findBookingOrThrow = async (serviceBookingId) => {
  const booking = await ServiceBooking.findOne({ serviceBookingId });
  if (!booking) {
    throw ApiError.notFound('Service booking not found');
  }
  return booking;
};

const notifyBookingEvent = async ({ recipient, type, title, message, relatedPet, bookingId }) => {
  return createNotificationIfNotDuplicate({
    recipient,
    type,
    title,
    message,
    relatedPet,
    relatedEntityType: 'service_booking',
    relatedEntityId: bookingId,
    scheduledFor: new Date(),
  });
};

const emailBookingCreated = async ({ recipientUserId, booking }) => {
  const recipient = await User.findById(recipientUserId);
  if (!recipient?.email) return;

  const { subject, html, text } = buildServiceBookingCreatedEmail({
    serviceBookingId: booking.serviceBookingId,
    petName: booking.petSnapshot?.name,
    serviceTitle: booking.serviceSnapshot?.title,
    providerName: booking.providerSnapshot?.businessName,
    requestedStart: booking.requestedStart,
    actionUrl: `${env.clientUrl}/service-bookings/${booking.serviceBookingId}`,
  });

  await sendTransactionalEmailSafely({
    to: recipient.email,
    subject,
    html,
    text,
    templateName: EMAIL_TEMPLATE_NAMES.SERVICE_BOOKING_CREATED,
    metadata: { serviceBookingId: booking.serviceBookingId },
  });
};

const emailBookingStatus = async ({ recipientUserId, booking, statusLabel, statusMessage }) => {
  const recipient = await User.findById(recipientUserId);
  if (!recipient?.email) return;

  const { subject, html, text } = buildServiceBookingStatusEmail({
    serviceBookingId: booking.serviceBookingId,
    petName: booking.petSnapshot?.name,
    serviceTitle: booking.serviceSnapshot?.title,
    statusLabel,
    statusMessage,
    actionUrl: `${env.clientUrl}/service-bookings/${booking.serviceBookingId}`,
  });

  await sendTransactionalEmailSafely({
    to: recipient.email,
    subject,
    html,
    text,
    templateName: EMAIL_TEMPLATE_NAMES.SERVICE_BOOKING_STATUS,
    metadata: { serviceBookingId: booking.serviceBookingId, statusLabel },
  });
};

export const createServiceBooking = async (ownerId, petId, data) => {
  const pet = await findOwnedActivePet(petId, ownerId);

  const listing = await ServiceListing.findOne({
    serviceListingId: data.serviceListingId,
    status: SERVICE_LISTING_STATUS.PUBLISHED,
    isActive: true,
  });

  if (!listing) {
    throw ApiError.notFound('Service listing not found or not available for booking');
  }

  const provider = await Provider.findById(listing.providerProfile);
  if (!provider || provider.verificationStatus !== VERIFICATION_STATUS.APPROVED) {
    throw ApiError.badRequest('This provider is not currently approved');
  }

  if (String(provider.user) === String(ownerId)) {
    throw ApiError.forbidden('Providers cannot book their own service');
  }

  if (listing.supportedSpecies.length > 0 && !listing.supportedSpecies.includes(pet.species)) {
    throw ApiError.badRequest('This service does not support the pet species');
  }

  const requestedStart = new Date(data.requestedStart);
  // requestedEnd is always derived from the listing's own durationMinutes
  // server-side — a client-supplied end time is never trusted, since that
  // would let an owner claim an arbitrarily short (or long) slot.
  const durationMinutes = listing.durationMinutes || DEFAULT_SERVICE_DURATION_MINUTES;
  const requestedEnd = new Date(requestedStart.getTime() + durationMinutes * 60 * 1000);

  const isAvailable = await isWithinProviderAvailability(provider._id, requestedStart, requestedEnd);
  if (!isAvailable) {
    throw ApiError.badRequest('The requested time is outside this provider\'s available hours');
  }

  const ownerAccount = await User.findById(ownerId);

  const session = await mongoose.startSession();
  let booking;

  try {
    await session.withTransaction(async () => {
      // Bump a counter on the Provider document as part of this
      // transaction. This is a real write on a shared document, so two
      // concurrent createServiceBooking calls for the same provider will
      // have one aborted by MongoDB's write-conflict detection and
      // retried by session.withTransaction() — without this, a plain
      // read-then-insert overlap check has no such guarantee, since the
      // newly inserted booking documents are never the same document
      // across the two transactions and so never conflict on their own.
      await Provider.updateOne(
        { _id: provider._id },
        { $inc: { bookingLockVersion: 1 } },
        { session }
      );

      // Interval-overlap check across ALL of this provider's bookings
      // (not just this listing) — existingStart < requestedEnd AND
      // existingEnd > requestedStart. Bookings in a non-blocking status
      // (rejected/completed/cancelled) never conflict.
      const overlapping = await ServiceBooking.findOne({
        provider: provider.user,
        status: { $nin: NON_BLOCKING_BOOKING_STATUSES },
        requestedStart: { $lt: requestedEnd },
        requestedEnd: { $gt: requestedStart },
      }).session(session);

      if (overlapping) {
        throw ApiError.conflict('This time slot overlaps with an existing booking. Please choose another slot.');
      }

      const [created] = await ServiceBooking.create(
        [
          {
            owner: ownerId,
            pet: pet._id,
            provider: provider.user,
            providerProfile: provider._id,
            serviceListing: listing._id,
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
            providerSnapshot: {
              providerId: provider.providerId,
              businessName: provider.businessName,
              providerType: provider.providerType,
              phone: provider.phone,
            },
            serviceSnapshot: {
              serviceListingId: listing.serviceListingId,
              title: listing.title,
              category: listing.category,
              price: listing.price,
              durationMinutes: listing.durationMinutes,
            },
            requestedStart,
            requestedEnd,
            ownerMessage: data.ownerMessage,
            serviceAddress: data.serviceAddress,
            status: SERVICE_BOOKING_STATUS.REQUESTED,
            priceSnapshot: listing.price,
            paymentStatus: 'not_implemented',
          },
        ],
        { session }
      );

      booking = created;
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw ApiError.conflict('This time slot overlaps with an existing booking. Please choose another slot.');
    }
    throw error;
  } finally {
    await session.endSession();
  }

  await notifyBookingEvent({
    recipient: ownerId,
    type: 'service_booking_requested',
    title: 'Service booking requested',
    message: `Your booking request for ${listing.title} has been submitted.`,
    relatedPet: pet._id,
    bookingId: booking.serviceBookingId,
  });
  await emailBookingCreated({ recipientUserId: ownerId, booking });

  await notifyBookingEvent({
    recipient: provider.user,
    type: 'service_booking_requested',
    title: 'New service booking request',
    message: `A new booking request has been submitted for ${listing.title}.`,
    relatedPet: pet._id,
    bookingId: booking.serviceBookingId,
  });
  await emailBookingCreated({ recipientUserId: provider.user, booking });

  publishToAdmin(SOCKET_EVENTS.SERVICE_BOOKING_CREATED, {
    serviceBookingId: booking.serviceBookingId,
    status: booking.status,
    createdAt: booking.createdAt,
  });

  return booking;
};

export const listMyServiceBookings = async (ownerId) => {
  return ServiceBooking.find({ owner: ownerId }).sort({ requestedStart: -1 });
};

export const getMyServiceBookingById = async (ownerId, serviceBookingId) => {
  const booking = await findBookingOrThrow(serviceBookingId);

  if (String(booking.owner) !== String(ownerId)) {
    throw ApiError.notFound('Service booking not found');
  }

  return booking;
};

export const cancelServiceBookingByOwner = async (ownerId, serviceBookingId, cancellationReason) => {
  return transitionBooking({
    serviceBookingId,
    nextStatus: SERVICE_BOOKING_STATUS.CANCELLED_BY_OWNER,
    ownershipCheck: (booking) => String(booking.owner) === String(ownerId),
    allowedStatuses: OWNER_CANCELLABLE_BOOKING_STATUSES,
    actorId: ownerId,
    extraFields: { cancelledAt: new Date(), cancelledBy: ownerId, cancellationReason },
    notification: {
      type: 'service_booking_cancelled',
      title: 'Service booking cancelled',
      recipientField: 'provider',
    },
  });
};

export const listServiceBookingsForProvider = async (providerUserId) => {
  return ServiceBooking.find({ provider: providerUserId }).sort({ requestedStart: -1 });
};

export const getServiceBookingForProvider = async (providerUserId, serviceBookingId) => {
  const booking = await findBookingOrThrow(serviceBookingId);

  if (String(booking.provider) !== String(providerUserId)) {
    throw ApiError.notFound('Service booking not found');
  }

  return booking;
};

export const acceptServiceBooking = async (providerUserId, serviceBookingId) => {
  return transitionBooking({
    serviceBookingId,
    nextStatus: SERVICE_BOOKING_STATUS.ACCEPTED,
    ownershipCheck: (booking) => String(booking.provider) === String(providerUserId),
    actorId: providerUserId,
    extraFields: { acceptedAt: new Date(), acceptedBy: providerUserId },
    notification: {
      type: 'service_booking_accepted',
      title: 'Service booking accepted',
      recipientField: 'owner',
    },
  });
};

export const rejectServiceBooking = async (providerUserId, serviceBookingId, rejectionReason) => {
  return transitionBooking({
    serviceBookingId,
    nextStatus: SERVICE_BOOKING_STATUS.REJECTED,
    ownershipCheck: (booking) => String(booking.provider) === String(providerUserId),
    actorId: providerUserId,
    extraFields: {
      rejectedAt: new Date(),
      rejectedBy: providerUserId,
      rejectionReason,
    },
    notification: {
      type: 'service_booking_rejected',
      title: 'Service booking rejected',
      recipientField: 'owner',
    },
  });
};

export const startServiceBooking = async (providerUserId, serviceBookingId) => {
  return transitionBooking({
    serviceBookingId,
    nextStatus: SERVICE_BOOKING_STATUS.IN_PROGRESS,
    ownershipCheck: (booking) => String(booking.provider) === String(providerUserId),
    actorId: providerUserId,
    extraFields: { startedAt: new Date() },
    notification: {
      type: 'service_booking_started',
      title: 'Service booking started',
      recipientField: 'owner',
    },
  });
};

export const completeServiceBooking = async (providerUserId, serviceBookingId) => {
  return transitionBooking({
    serviceBookingId,
    nextStatus: SERVICE_BOOKING_STATUS.COMPLETED,
    ownershipCheck: (booking) => String(booking.provider) === String(providerUserId),
    actorId: providerUserId,
    extraFields: { completedAt: new Date(), completedBy: providerUserId },
    notification: {
      type: 'service_booking_completed',
      title: 'Service booking completed',
      recipientField: 'owner',
    },
  });
};

export const cancelServiceBookingByProvider = async (providerUserId, serviceBookingId, cancellationReason) => {
  return transitionBooking({
    serviceBookingId,
    nextStatus: SERVICE_BOOKING_STATUS.CANCELLED_BY_PROVIDER,
    ownershipCheck: (booking) => String(booking.provider) === String(providerUserId),
    allowedStatuses: PROVIDER_CANCELLABLE_BOOKING_STATUSES,
    actorId: providerUserId,
    extraFields: {
      cancelledAt: new Date(),
      cancelledBy: providerUserId,
      cancellationReason,
    },
    notification: {
      type: 'service_booking_cancelled',
      title: 'Service booking cancelled',
      recipientField: 'owner',
    },
  });
};

const transitionBooking = async ({
  serviceBookingId,
  nextStatus,
  ownershipCheck,
  allowedStatuses,
  extraFields,
  notification,
}) => {
  const session = await mongoose.startSession();
  let booking;

  try {
    await session.withTransaction(async () => {
      const found = await ServiceBooking.findOne({ serviceBookingId }).session(session);

      if (!found || !ownershipCheck(found)) {
        throw ApiError.notFound('Service booking not found');
      }

      assertTransition(found.status, nextStatus);

      if (allowedStatuses && !allowedStatuses.includes(found.status)) {
        throw ApiError.badRequest(`Cannot transition a booking with status "${found.status}"`);
      }

      found.status = nextStatus;
      Object.assign(found, extraFields);

      await found.save({ session });
      booking = found;
    });
  } finally {
    await session.endSession();
  }

  if (notification) {
    const recipient = notification.recipientField === 'owner' ? booking.owner : booking.provider;
    const statusMessage = `Your service booking ${booking.serviceBookingId} status is now "${nextStatus}".`;

    await notifyBookingEvent({
      recipient,
      type: notification.type,
      title: notification.title,
      message: statusMessage,
      relatedPet: booking.pet,
      bookingId: booking.serviceBookingId,
    });
    await emailBookingStatus({
      recipientUserId: recipient,
      booking,
      statusLabel: nextStatus,
      statusMessage,
    });
  }

  publishToAdmin(SOCKET_EVENTS.SERVICE_BOOKING_UPDATED, {
    serviceBookingId: booking.serviceBookingId,
    status: booking.status,
    updatedAt: booking.updatedAt,
  });

  return booking;
};
