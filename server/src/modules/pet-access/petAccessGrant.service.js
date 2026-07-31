import { PetAccessGrant } from './petAccessGrant.model.js';
import { Pet } from '../pets/pet.model.js';
import { Veterinarian } from '../veterinarians/veterinarian.model.js';
import { ApiError } from '../../core/ApiError.js';
import { ACCESS_GRANT_STATUS } from '../../shared/constants/medicalRecordStatuses.js';
import { VERIFICATION_STATUS } from '../../shared/constants/verificationStatuses.js';
import { ACCOUNT_STATUS } from '../../shared/constants/statuses.js';

const findOwnedActivePet = async (petId, ownerId) => {
  const pet = await Pet.findOne({ petId, owner: ownerId, isActive: true });

  if (!pet) {
    throw ApiError.notFound('Pet not found');
  }

  return pet;
};

export const grantVeterinarianAccess = async (ownerId, petId, { veterinarianId, expiresAt }) => {
  const pet = await findOwnedActivePet(petId, ownerId);

  const veterinarianProfile = await Veterinarian.findOne({ veterinarianId }).populate(
    'user',
    'accountStatus'
  );

  if (!veterinarianProfile) {
    throw ApiError.notFound('Veterinarian not found');
  }

  if (veterinarianProfile.verificationStatus !== VERIFICATION_STATUS.APPROVED) {
    throw ApiError.badRequest('Access can only be granted to an approved veterinarian');
  }

  if (veterinarianProfile.user?.accountStatus !== ACCOUNT_STATUS.ACTIVE) {
    throw ApiError.badRequest('The veterinarian account is not active');
  }

  const existingActiveGrant = await PetAccessGrant.findOne({
    pet: pet._id,
    veterinarian: veterinarianProfile.user._id,
    status: ACCESS_GRANT_STATUS.ACTIVE,
    expiresAt: { $gt: new Date() },
  });

  if (existingActiveGrant) {
    throw ApiError.conflict('An active access grant already exists for this veterinarian');
  }

  const grant = await PetAccessGrant.create({
    pet: pet._id,
    owner: ownerId,
    veterinarian: veterinarianProfile.user._id,
    veterinarianProfile: veterinarianProfile._id,
    expiresAt,
  });

  return grant;
};

export const listAccessGrantsForPet = async (ownerId, petId) => {
  const pet = await findOwnedActivePet(petId, ownerId);

  return PetAccessGrant.find({ pet: pet._id }).sort({ createdAt: -1 });
};

export const revokeAccessGrant = async (ownerId, petId, accessGrantId) => {
  const pet = await findOwnedActivePet(petId, ownerId);

  const grant = await PetAccessGrant.findOne({ accessGrantId, pet: pet._id });

  if (!grant) {
    throw ApiError.notFound('Access grant not found');
  }

  if (grant.status !== ACCESS_GRANT_STATUS.ACTIVE) {
    throw ApiError.badRequest('Only an active access grant can be revoked');
  }

  grant.status = ACCESS_GRANT_STATUS.REVOKED;
  grant.revokedAt = new Date();
  grant.revokedBy = ownerId;
  await grant.save();

  return grant;
};

export const findValidAccessGrant = async (petMongoId, veterinarianUserId) => {
  const grant = await PetAccessGrant.findOne({
    pet: petMongoId,
    veterinarian: veterinarianUserId,
    status: ACCESS_GRANT_STATUS.ACTIVE,
  });

  if (!grant) {
    return null;
  }

  if (grant.expiresAt <= new Date()) {
    grant.status = ACCESS_GRANT_STATUS.EXPIRED;
    await grant.save();
    return null;
  }

  return grant;
};
