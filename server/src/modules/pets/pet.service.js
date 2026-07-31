import { Pet } from './pet.model.js';
import { Owner } from '../owners/owner.model.js';
import { ApiError } from '../../core/ApiError.js';

const findOwnedActivePet = async (petId, ownerId) => {
  const pet = await Pet.findOne({ petId, owner: ownerId, isActive: true });

  if (!pet) {
    throw ApiError.notFound('Pet not found');
  }

  return pet;
};

export const createPet = async (ownerId, petData) => {
  if (petData.microchipNumber) {
    const existing = await Pet.findOne({ microchipNumber: petData.microchipNumber });
    if (existing) {
      throw ApiError.conflict('A pet with this microchip number already exists');
    }
  }

  const pet = await Pet.create({ ...petData, owner: ownerId });
  return pet;
};

export const listMyPets = async (ownerId) => {
  return Pet.find({ owner: ownerId, isActive: true }).sort({ createdAt: -1 });
};

export const getMyPetById = async (petId, ownerId) => {
  return findOwnedActivePet(petId, ownerId);
};

export const updateMyPet = async (petId, ownerId, updates) => {
  const pet = await findOwnedActivePet(petId, ownerId);

  if (updates.microchipNumber && updates.microchipNumber !== pet.microchipNumber) {
    const existing = await Pet.findOne({
      microchipNumber: updates.microchipNumber,
      _id: { $ne: pet._id },
    });
    if (existing) {
      throw ApiError.conflict('A pet with this microchip number already exists');
    }
  }

  Object.assign(pet, updates);
  await pet.save();

  return pet;
};

export const softDeleteMyPet = async (petId, ownerId) => {
  const pet = await findOwnedActivePet(petId, ownerId);

  pet.isActive = false;
  await pet.save();

  return pet;
};

export const getPetPassport = async (petId, ownerId) => {
  const pet = await findOwnedActivePet(petId, ownerId);
  const owner = await Owner.findOne({ user: ownerId }).populate(
    'user',
    'firstName lastName phone'
  );

  return {
    pet: {
      petId: pet.petId,
      name: pet.name,
      species: pet.species,
      breed: pet.breed,
      sex: pet.sex,
      dateOfBirth: pet.dateOfBirth,
      colour: pet.colour,
      weight: pet.weight,
      microchipNumber: pet.microchipNumber,
      photo: pet.photo,
      passportCode: pet.passportCode,
    },
    owner: {
      ownerId: owner?.ownerId || null,
      firstName: owner?.user?.firstName || null,
      lastName: owner?.user?.lastName || null,
      phone: owner?.user?.phone || null,
    },
    medicalSummary: {
      status: 'Not implemented yet',
      message: 'Medical records will be added in the veterinarian module.',
    },
  };
};
