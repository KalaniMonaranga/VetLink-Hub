import { Owner } from './owner.model.js';

export const getOrCreateOwnerProfile = async (userId) => {
  let owner = await Owner.findOne({ user: userId });

  if (!owner) {
    owner = await Owner.create({ user: userId });
  }

  return owner;
};

export const updateOwnerProfile = async (userId, updates) => {
  const owner = await getOrCreateOwnerProfile(userId);

  if (updates.address) {
    owner.address = { ...owner.address?.toObject?.(), ...updates.address };
  }

  if (updates.emergencyContact) {
    owner.emergencyContact = {
      ...owner.emergencyContact?.toObject?.(),
      ...updates.emergencyContact,
    };
  }

  if (updates.notificationPreferences) {
    owner.notificationPreferences = {
      ...owner.notificationPreferences?.toObject?.(),
      ...updates.notificationPreferences,
    };
  }

  await owner.save();
  return owner;
};
