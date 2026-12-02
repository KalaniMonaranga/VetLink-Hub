import mongoose from 'mongoose';
import { Veterinarian } from '../veterinarians/veterinarian.model.js';
import { Provider } from '../providers/provider.model.js';
import { User } from '../users/user.model.js';
import { ApiError } from '../../core/ApiError.js';
import { createNotificationIfNotDuplicate } from '../notifications/notification.service.js';
import { publishToAdmin, getSocketIoInstance } from '../../realtime/realtimePublisher.js';
import { disconnectUserSockets } from '../../realtime/socketServer.js';
import { SOCKET_EVENTS } from '../../realtime/eventNames.js';
import { VERIFICATION_STATUS } from '../../shared/constants/verificationStatuses.js';
import { ACCOUNT_STATUS } from '../../shared/constants/statuses.js';
import { sendTransactionalEmailSafely } from '../email/sendTransactionalEmailSafely.js';
import { EMAIL_TEMPLATE_NAMES } from '../email/email.constants.js';
import { buildVerificationDecisionEmail } from '../email/templates/verificationDecisionEmailTemplate.js';
import { env } from '../../config/environment.js';

const DECISION_BY_VERIFICATION_STATUS = {
  [VERIFICATION_STATUS.APPROVED]: 'approved',
  [VERIFICATION_STATUS.REJECTED]: 'rejected',
  [VERIFICATION_STATUS.SUSPENDED]: 'suspended',
};

const PROFILE_MODELS = {
  veterinarian: Veterinarian,
  provider: Provider,
};

const findProfileOrThrow = async (type, businessId, idField) => {
  const Model = PROFILE_MODELS[type];
  const profile = await Model.findOne({ [idField]: businessId });

  if (!profile) {
    throw ApiError.notFound(`${type === 'veterinarian' ? 'Veterinarian' : 'Provider'} not found`);
  }

  return profile;
};

export const listPendingVeterinarians = async () => {
  return Veterinarian.find({ verificationStatus: VERIFICATION_STATUS.PENDING }).sort({
    submittedAt: 1,
  });
};

export const getVeterinarianById = async (veterinarianId) => {
  return findProfileOrThrow('veterinarian', veterinarianId, 'veterinarianId');
};

export const listPendingProviders = async () => {
  return Provider.find({ verificationStatus: VERIFICATION_STATUS.PENDING }).sort({
    submittedAt: 1,
  });
};

export const getProviderById = async (providerId) => {
  return findProfileOrThrow('provider', providerId, 'providerId');
};

const applyDecision = async ({
  type,
  businessId,
  idField,
  adminId,
  verificationStatus,
  accountStatus,
  rejectionReason,
}) => {
  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      const Model = PROFILE_MODELS[type];
      const profile = await Model.findOne({ [idField]: businessId }).session(session);

      if (!profile) {
        throw ApiError.notFound(
          `${type === 'veterinarian' ? 'Veterinarian' : 'Provider'} not found`
        );
      }

      profile.verificationStatus = verificationStatus;
      profile.reviewedAt = new Date();
      profile.reviewedBy = adminId;
      profile.rejectionReason = rejectionReason ?? undefined;

      await profile.save({ session });

      const updatedUser = await User.findByIdAndUpdate(
        profile.user,
        { accountStatus },
        { new: true, session }
      );

      if (!updatedUser) {
        throw ApiError.notFound('Linked user account not found');
      }

      result = profile;
    });

    await createNotificationIfNotDuplicate({
      recipient: result.user,
      type: 'verification_updated',
      title: 'Verification status updated',
      message: `Your ${type} verification status is now "${result.verificationStatus}".`,
      relatedEntityType: type,
      relatedEntityId: businessId,
      scheduledFor: new Date(),
    });

    const recipientUser = await User.findById(result.user);
    if (recipientUser?.email) {
      const { subject, html, text } = buildVerificationDecisionEmail({
        profileType: type,
        businessId,
        decision: DECISION_BY_VERIFICATION_STATUS[result.verificationStatus],
        rejectionReason: result.rejectionReason,
        actionUrl: `${env.clientUrl}/${type === 'veterinarian' ? 'veterinarian' : 'provider'}/profile`,
      });

      await sendTransactionalEmailSafely({
        to: recipientUser.email,
        subject,
        html,
        text,
        templateName: EMAIL_TEMPLATE_NAMES.VERIFICATION_DECISION,
        metadata: { entityType: type, businessId },
      });
    }

    publishToAdmin(SOCKET_EVENTS.VERIFICATION_UPDATED, {
      entityType: type,
      entityBusinessId: businessId,
      verificationStatus: result.verificationStatus,
      updatedAt: result.updatedAt,
    });

    if (accountStatus === ACCOUNT_STATUS.SUSPENDED) {
      disconnectUserSockets(getSocketIoInstance(), result.user);
    }

    return result;
  } finally {
    await session.endSession();
  }
};

export const approveVeterinarian = (veterinarianId, adminId) =>
  applyDecision({
    type: 'veterinarian',
    businessId: veterinarianId,
    idField: 'veterinarianId',
    adminId,
    verificationStatus: VERIFICATION_STATUS.APPROVED,
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  });

export const rejectVeterinarian = (veterinarianId, adminId, rejectionReason) =>
  applyDecision({
    type: 'veterinarian',
    businessId: veterinarianId,
    idField: 'veterinarianId',
    adminId,
    verificationStatus: VERIFICATION_STATUS.REJECTED,
    accountStatus: ACCOUNT_STATUS.REJECTED,
    rejectionReason,
  });

export const suspendVeterinarian = (veterinarianId, adminId) =>
  applyDecision({
    type: 'veterinarian',
    businessId: veterinarianId,
    idField: 'veterinarianId',
    adminId,
    verificationStatus: VERIFICATION_STATUS.SUSPENDED,
    accountStatus: ACCOUNT_STATUS.SUSPENDED,
  });

export const approveProvider = (providerId, adminId) =>
  applyDecision({
    type: 'provider',
    businessId: providerId,
    idField: 'providerId',
    adminId,
    verificationStatus: VERIFICATION_STATUS.APPROVED,
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  });

export const rejectProvider = (providerId, adminId, rejectionReason) =>
  applyDecision({
    type: 'provider',
    businessId: providerId,
    idField: 'providerId',
    adminId,
    verificationStatus: VERIFICATION_STATUS.REJECTED,
    accountStatus: ACCOUNT_STATUS.REJECTED,
    rejectionReason,
  });

export const suspendProvider = (providerId, adminId) =>
  applyDecision({
    type: 'provider',
    businessId: providerId,
    idField: 'providerId',
    adminId,
    verificationStatus: VERIFICATION_STATUS.SUSPENDED,
    accountStatus: ACCOUNT_STATUS.SUSPENDED,
  });
