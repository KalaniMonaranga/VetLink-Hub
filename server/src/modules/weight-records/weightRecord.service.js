import { WeightRecord } from './weightRecord.model.js';
import { Pet } from '../pets/pet.model.js';
import { ApiError } from '../../core/ApiError.js';
import { findValidAccessGrant } from '../pet-access/petAccessGrant.service.js';

const findOwnedActivePet = async (petId, ownerId) => {
  const pet = await Pet.findOne({ petId, owner: ownerId, isActive: true });
  if (!pet) {
    throw ApiError.notFound('Pet not found');
  }
  return pet;
};

const findAnyActivePet = async (petId) => {
  const pet = await Pet.findOne({ petId, isActive: true });
  if (!pet) {
    throw ApiError.notFound('Pet not found');
  }
  return pet;
};

export const recordOwnerWeight = async (ownerId, petId, data) => {
  const pet = await findOwnedActivePet(petId, ownerId);

  return WeightRecord.create({
    ...data,
    pet: pet._id,
    owner: pet.owner,
    recordedBy: ownerId,
    recordedByRole: 'owner',
    isVerified: false,
  });
};

export const recordVeterinarianWeight = async (veterinarianUser, veterinarianProfile, petId, data) => {
  const pet = await findAnyActivePet(petId);

  const grant = await findValidAccessGrant(pet._id, veterinarianUser.id);
  if (!grant) {
    throw ApiError.forbidden('You do not have an active access grant for this pet');
  }

  return WeightRecord.create({
    ...data,
    pet: pet._id,
    owner: pet.owner,
    recordedBy: veterinarianUser.id,
    recordedByRole: 'veterinarian',
    isVerified: true,
    veterinarianProfile: veterinarianProfile._id,
  });
};

export const listWeightRecordsForPet = async (requestingUser, petId) => {
  let pet;

  if (requestingUser.role === 'owner') {
    pet = await findOwnedActivePet(petId, requestingUser.id);
  } else if (requestingUser.role === 'veterinarian') {
    pet = await findAnyActivePet(petId);
    const grant = await findValidAccessGrant(pet._id, requestingUser.id);
    if (!grant) {
      throw ApiError.forbidden('You do not have an active access grant for this pet');
    }
  } else {
    throw ApiError.forbidden('You do not have permission to view weight records');
  }

  return WeightRecord.find({ pet: pet._id }).sort({ recordedAt: 1 });
};
