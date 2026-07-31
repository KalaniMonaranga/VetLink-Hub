import { Vaccination } from './vaccination.model.js';
import { Pet } from '../pets/pet.model.js';
import { ApiError } from '../../core/ApiError.js';
import {
  VACCINATION_SOURCE,
  VACCINATION_VERIFICATION_STATUS,
} from '../../shared/constants/vaccinationStatuses.js';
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

const requireValidGrant = async (petMongoId, veterinarianUserId) => {
  const grant = await findValidAccessGrant(petMongoId, veterinarianUserId);
  if (!grant) {
    throw ApiError.forbidden('You do not have an active access grant for this pet');
  }
  return grant;
};

export const addOwnerReportedVaccination = async (ownerId, petId, data) => {
  const pet = await findOwnedActivePet(petId, ownerId);

  const vaccination = await Vaccination.create({
    ...data,
    pet: pet._id,
    owner: ownerId,
    source: VACCINATION_SOURCE.OWNER_REPORTED,
    verificationStatus: VACCINATION_VERIFICATION_STATUS.UNVERIFIED,
    createdByUser: ownerId,
  });

  return vaccination;
};

export const recordVeterinarianVaccination = async (
  veterinarianUser,
  veterinarianProfile,
  petId,
  data
) => {
  const pet = await findAnyActivePet(petId);
  await requireValidGrant(pet._id, veterinarianUser.id);

  const vaccination = await Vaccination.create({
    ...data,
    pet: pet._id,
    owner: pet.owner,
    veterinarian: veterinarianUser.id,
    veterinarianProfile: veterinarianProfile._id,
    source: VACCINATION_SOURCE.VETERINARIAN_RECORDED,
    verificationStatus: VACCINATION_VERIFICATION_STATUS.VERIFIED,
    verifiedBy: veterinarianUser.id,
    verifiedAt: new Date(),
    createdByUser: veterinarianUser.id,
  });

  return vaccination;
};

export const listVaccinationsForPet = async (requestingUser, petId) => {
  let pet;

  if (requestingUser.role === 'owner') {
    pet = await findOwnedActivePet(petId, requestingUser.id);
  } else if (requestingUser.role === 'veterinarian') {
    pet = await findAnyActivePet(petId);
    await requireValidGrant(pet._id, requestingUser.id);
  } else {
    throw ApiError.forbidden('You do not have permission to view vaccination records');
  }

  return Vaccination.find({ pet: pet._id, isActive: true }).sort({ administeredDate: -1 });
};

export const listUpcomingVaccinationsForPet = async (ownerId, petId) => {
  const pet = await findOwnedActivePet(petId, ownerId);

  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  return Vaccination.find({
    pet: pet._id,
    isActive: true,
    nextDueDate: { $ne: null, $lte: in30Days },
  }).sort({ nextDueDate: 1 });
};

const findVaccinationOrThrow = async (vaccinationId) => {
  const vaccination = await Vaccination.findOne({ vaccinationId, isActive: true });
  if (!vaccination) {
    throw ApiError.notFound('Vaccination record not found');
  }
  return vaccination;
};

export const updateVeterinarianVaccination = async (veterinarianUser, vaccinationId, updates) => {
  const vaccination = await findVaccinationOrThrow(vaccinationId);

  if (
    vaccination.source !== VACCINATION_SOURCE.VETERINARIAN_RECORDED ||
    String(vaccination.veterinarian) !== String(veterinarianUser.id)
  ) {
    throw ApiError.forbidden('You can only update vaccination records you created');
  }

  await requireValidGrant(vaccination.pet, veterinarianUser.id);

  Object.assign(vaccination, updates);
  await vaccination.save();

  return vaccination;
};

export const verifyVaccination = async (veterinarianUser, veterinarianProfile, vaccinationId) => {
  const vaccination = await findVaccinationOrThrow(vaccinationId);

  if (vaccination.verificationStatus === VACCINATION_VERIFICATION_STATUS.VERIFIED) {
    throw ApiError.badRequest('This vaccination record is already verified');
  }

  await requireValidGrant(vaccination.pet, veterinarianUser.id);

  vaccination.verificationStatus = VACCINATION_VERIFICATION_STATUS.VERIFIED;
  vaccination.verifiedBy = veterinarianUser.id;
  vaccination.verifiedAt = new Date();
  vaccination.veterinarian = veterinarianUser.id;
  vaccination.veterinarianProfile = veterinarianProfile._id;

  await vaccination.save();

  return vaccination;
};
