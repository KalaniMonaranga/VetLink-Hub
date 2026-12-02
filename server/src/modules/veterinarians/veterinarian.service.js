import { Veterinarian } from './veterinarian.model.js';
import { User } from '../users/user.model.js';
import { ApiError } from '../../core/ApiError.js';
import { sendTransactionalEmailSafely } from '../email/sendTransactionalEmailSafely.js';
import { EMAIL_TEMPLATE_NAMES } from '../email/email.constants.js';
import { buildVerificationSubmittedEmail } from '../email/templates/verificationSubmittedEmailTemplate.js';

export const getOrCreateVeterinarianProfile = async (userId) => {
  let veterinarian = await Veterinarian.findOne({ user: userId });

  if (!veterinarian) {
    veterinarian = await Veterinarian.create({ user: userId });
  }

  return veterinarian;
};

export const updateVeterinarianProfile = async (userId, updates) => {
  const veterinarian = await getOrCreateVeterinarianProfile(userId);

  if (
    updates.doctorRegistrationNumber &&
    updates.doctorRegistrationNumber !== veterinarian.doctorRegistrationNumber
  ) {
    const existing = await Veterinarian.findOne({
      doctorRegistrationNumber: updates.doctorRegistrationNumber,
      _id: { $ne: veterinarian._id },
    });
    if (existing) {
      throw ApiError.conflict('This doctor registration number is already in use');
    }
  }

  if (updates.nic && updates.nic !== veterinarian.nic) {
    const existing = await Veterinarian.findOne({
      nic: updates.nic,
      _id: { $ne: veterinarian._id },
    });
    if (existing) {
      throw ApiError.conflict('This NIC is already in use');
    }
  }

  Object.assign(veterinarian, updates);
  await veterinarian.save();

  return veterinarian;
};

export const submitVeterinarianProfile = async (userId) => {
  const veterinarian = await getOrCreateVeterinarianProfile(userId);

  const missingFields = [];
  if (!veterinarian.doctorRegistrationNumber) missingFields.push('doctorRegistrationNumber');
  if (!veterinarian.nic) missingFields.push('nic');

  if (missingFields.length > 0) {
    throw ApiError.badRequest(
      'Cannot submit an incomplete profile',
      missingFields.map((field) => `${field} is required before submission`)
    );
  }

  veterinarian.submittedAt = new Date();
  await veterinarian.save();

  const recipientUser = await User.findById(userId);
  if (recipientUser?.email) {
    const { subject, html, text } = buildVerificationSubmittedEmail({
      profileType: 'veterinarian',
      businessId: veterinarian.veterinarianId,
    });

    await sendTransactionalEmailSafely({
      to: recipientUser.email,
      subject,
      html,
      text,
      templateName: EMAIL_TEMPLATE_NAMES.VERIFICATION_SUBMITTED,
      metadata: { entityType: 'veterinarian', businessId: veterinarian.veterinarianId },
    });
  }

  return veterinarian;
};
