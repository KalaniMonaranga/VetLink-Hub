import { Provider } from './provider.model.js';
import { ApiError } from '../../core/ApiError.js';

const DRAFT_BUSINESS_NAME = 'Untitled business';
const DRAFT_PROVIDER_TYPE = 'pet_store';

export const getOrCreateProviderProfile = async (userId) => {
  let provider = await Provider.findOne({ user: userId });

  if (!provider) {
    provider = await Provider.create({
      user: userId,
      businessName: DRAFT_BUSINESS_NAME,
      providerType: DRAFT_PROVIDER_TYPE,
    });
  }

  return provider;
};

export const updateProviderProfile = async (userId, updates) => {
  const provider = await getOrCreateProviderProfile(userId);

  if (
    updates.registrationNumber &&
    updates.registrationNumber !== provider.registrationNumber
  ) {
    const existing = await Provider.findOne({
      registrationNumber: updates.registrationNumber,
      _id: { $ne: provider._id },
    });
    if (existing) {
      throw ApiError.conflict('This registration number is already in use');
    }
  }

  if (updates.address) {
    updates.address = { ...provider.address?.toObject?.(), ...updates.address };
  }

  Object.assign(provider, updates);
  await provider.save();

  return provider;
};

export const submitProviderProfile = async (userId) => {
  const provider = await getOrCreateProviderProfile(userId);

  const missingFields = [];
  if (!provider.businessName || provider.businessName === DRAFT_BUSINESS_NAME) {
    missingFields.push('businessName');
  }
  if (!provider.phone) {
    missingFields.push('phone');
  }

  if (missingFields.length > 0) {
    throw ApiError.badRequest(
      'Cannot submit an incomplete profile',
      missingFields.map((field) => `${field} is required before submission`)
    );
  }

  provider.submittedAt = new Date();
  await provider.save();

  return provider;
};
