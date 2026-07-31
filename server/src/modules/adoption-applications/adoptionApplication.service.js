import mongoose from 'mongoose';
import { AdoptionApplication } from './adoptionApplication.model.js';
import { AdoptionListing } from '../adoption-listings/adoptionListing.model.js';
import { User } from '../users/user.model.js';
import { ApiError } from '../../core/ApiError.js';
import { createNotificationIfNotDuplicate } from '../notifications/notification.service.js';
import { publishToAdmin } from '../../realtime/realtimePublisher.js';
import { SOCKET_EVENTS } from '../../realtime/eventNames.js';
import {
  ADOPTION_APPLICATION_STATUS,
  ALLOWED_APPLICATION_TRANSITIONS,
  ACTIVE_APPLICATION_STATUSES,
} from '../../shared/constants/adoptionStatuses.js';
import { ADOPTION_LISTING_STATUS } from '../../shared/constants/adoptionStatuses.js';

const assertTransition = (currentStatus, nextStatus) => {
  const allowed = ALLOWED_APPLICATION_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    throw ApiError.badRequest(`Invalid state transition from "${currentStatus}" to "${nextStatus}"`);
  }
};

const notifyApplicationEvent = async ({ recipient, type, title, message, applicationId }) => {
  return createNotificationIfNotDuplicate({
    recipient,
    type,
    title,
    message,
    relatedEntityType: 'adoption_application',
    relatedEntityId: applicationId,
    scheduledFor: new Date(),
  });
};

export const createApplication = async (applicantId, adoptionListingId, data) => {
  const listing = await AdoptionListing.findOne({
    adoptionListingId,
    status: ADOPTION_LISTING_STATUS.PUBLISHED,
    isActive: true,
  });

  if (!listing) {
    throw ApiError.notFound('Adoption listing not found or not accepting applications');
  }

  const existingActive = await AdoptionApplication.findOne({
    adoptionListing: listing._id,
    applicant: applicantId,
    status: { $in: ACTIVE_APPLICATION_STATUSES },
  });

  if (existingActive) {
    throw ApiError.conflict('You already have an active application for this listing');
  }

  const applicantAccount = await User.findById(applicantId);

  const application = await AdoptionApplication.create({
    adoptionListing: listing._id,
    provider: listing.provider,
    providerProfile: listing.providerProfile,
    applicant: applicantId,
    applicantSnapshot: {
      firstName: applicantAccount?.firstName,
      lastName: applicantAccount?.lastName,
      phone: applicantAccount?.phone,
      email: applicantAccount?.email,
    },
    answers: data.answers,
  });

  await notifyApplicationEvent({
    recipient: listing.provider,
    type: 'adoption_application_submitted',
    title: 'New adoption application',
    message: `A new application was submitted for ${listing.petName || 'your listing'}.`,
    applicationId: application.adoptionApplicationId,
  });

  publishToAdmin(SOCKET_EVENTS.ADOPTION_APPLICATION_CREATED, {
    adoptionApplicationId: application.adoptionApplicationId,
    status: application.status,
    createdAt: application.createdAt,
  });

  return application;
};

export const listMyApplications = async (applicantId) => {
  return AdoptionApplication.find({ applicant: applicantId }).sort({ createdAt: -1 });
};

const findApplicationOrThrow = async (adoptionApplicationId) => {
  const application = await AdoptionApplication.findOne({ adoptionApplicationId });
  if (!application) {
    throw ApiError.notFound('Adoption application not found');
  }
  return application;
};

export const getMyApplicationById = async (applicantId, adoptionApplicationId) => {
  const application = await findApplicationOrThrow(adoptionApplicationId);

  if (String(application.applicant) !== String(applicantId)) {
    throw ApiError.notFound('Adoption application not found');
  }

  return application;
};

export const withdrawApplication = async (applicantId, adoptionApplicationId) => {
  const application = await findApplicationOrThrow(adoptionApplicationId);

  if (String(application.applicant) !== String(applicantId)) {
    throw ApiError.notFound('Adoption application not found');
  }

  assertTransition(application.status, ADOPTION_APPLICATION_STATUS.WITHDRAWN);

  application.status = ADOPTION_APPLICATION_STATUS.WITHDRAWN;
  application.withdrawnAt = new Date();
  await application.save();

  await notifyApplicationEvent({
    recipient: application.provider,
    type: 'adoption_application_withdrawn',
    title: 'Adoption application withdrawn',
    message: 'An applicant has withdrawn their adoption application.',
    applicationId: application.adoptionApplicationId,
  });

  return application;
};

export const listApplicationsForProvider = async (providerUserId) => {
  return AdoptionApplication.find({ provider: providerUserId }).sort({ createdAt: -1 });
};

export const getApplicationForProvider = async (providerUserId, adoptionApplicationId) => {
  const application = await findApplicationOrThrow(adoptionApplicationId);

  if (String(application.provider) !== String(providerUserId)) {
    throw ApiError.notFound('Adoption application not found');
  }

  return application;
};

export const reviewApplication = async (providerUserId, adoptionApplicationId) => {
  const application = await getApplicationForProvider(providerUserId, adoptionApplicationId);

  assertTransition(application.status, ADOPTION_APPLICATION_STATUS.UNDER_REVIEW);

  application.status = ADOPTION_APPLICATION_STATUS.UNDER_REVIEW;
  application.reviewedAt = new Date();
  application.reviewedBy = providerUserId;
  await application.save();

  await notifyApplicationEvent({
    recipient: application.applicant,
    type: 'adoption_application_under_review',
    title: 'Application under review',
    message: 'Your adoption application is now under review.',
    applicationId: application.adoptionApplicationId,
  });

  return application;
};

export const approveApplication = async (providerUserId, adoptionApplicationId) => {
  const session = await mongoose.startSession();
  let application;
  let otherApplications = [];

  try {
    await session.withTransaction(async () => {
      const found = await AdoptionApplication.findOne({ adoptionApplicationId, provider: providerUserId }).session(session);

      if (!found) {
        throw ApiError.notFound('Adoption application not found');
      }

      assertTransition(found.status, ADOPTION_APPLICATION_STATUS.APPROVED);

      found.status = ADOPTION_APPLICATION_STATUS.APPROVED;
      found.reviewedAt = new Date();
      found.reviewedBy = providerUserId;
      await found.save({ session });

      const listing = await AdoptionListing.findById(found.adoptionListing).session(session);
      listing.status = ADOPTION_LISTING_STATUS.RESERVED;
      listing.reservedAt = new Date();
      await listing.save({ session });

      const others = await AdoptionApplication.find({
        adoptionListing: found.adoptionListing,
        _id: { $ne: found._id },
        status: { $in: ACTIVE_APPLICATION_STATUSES },
      }).session(session);

      for (const other of others) {
        other.status = ADOPTION_APPLICATION_STATUS.REJECTED;
        other.reviewedAt = new Date();
        other.reviewedBy = providerUserId;
        other.rejectionReason = 'Another applicant was approved for this listing';
        await other.save({ session });
      }

      otherApplications = others;
      application = found;
    });
  } finally {
    await session.endSession();
  }

  await notifyApplicationEvent({
    recipient: application.applicant,
    type: 'adoption_application_approved',
    title: 'Adoption application approved',
    message: 'Congratulations! Your adoption application has been approved.',
    applicationId: application.adoptionApplicationId,
  });

  for (const other of otherApplications) {
    await notifyApplicationEvent({
      recipient: other.applicant,
      type: 'adoption_application_rejected',
      title: 'Adoption application update',
      message: 'This listing has been reserved for another applicant.',
      applicationId: other.adoptionApplicationId,
    });
  }

  return application;
};

export const rejectApplication = async (providerUserId, adoptionApplicationId, rejectionReason) => {
  const application = await getApplicationForProvider(providerUserId, adoptionApplicationId);

  assertTransition(application.status, ADOPTION_APPLICATION_STATUS.REJECTED);

  application.status = ADOPTION_APPLICATION_STATUS.REJECTED;
  application.reviewedAt = new Date();
  application.reviewedBy = providerUserId;
  application.rejectionReason = rejectionReason;
  await application.save();

  await notifyApplicationEvent({
    recipient: application.applicant,
    type: 'adoption_application_rejected',
    title: 'Adoption application rejected',
    message: `Your adoption application was rejected: ${rejectionReason}`,
    applicationId: application.adoptionApplicationId,
  });

  return application;
};
