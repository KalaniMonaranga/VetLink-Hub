import { ConflictAlert } from './conflictAlert.model.js';
import { Pet } from '../pets/pet.model.js';
import { ApiError } from '../../core/ApiError.js';
import { findValidAccessGrant } from '../pet-access/petAccessGrant.service.js';
import { CONFLICT_ALERT_STATUS } from '../../shared/constants/conflictTypes.js';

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

export const listConflictAlertsForPet = async (requestingUser, petId) => {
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
    throw ApiError.forbidden('You do not have permission to view conflict alerts');
  }

  return ConflictAlert.find({ pet: pet._id }).sort({ createdAt: -1 });
};

export const getConflictAlertById = async (requestingUser, conflictAlertId) => {
  const alert = await ConflictAlert.findOne({ conflictAlertId });

  if (!alert) {
    throw ApiError.notFound('Conflict alert not found');
  }

  if (requestingUser.role === 'owner') {
    if (String(alert.owner) !== String(requestingUser.id)) {
      throw ApiError.notFound('Conflict alert not found');
    }
  } else if (requestingUser.role === 'veterinarian') {
    const grant = await findValidAccessGrant(alert.pet, requestingUser.id);
    if (!grant) {
      throw ApiError.forbidden('You do not have an active access grant for this pet');
    }
  } else {
    throw ApiError.forbidden('You do not have permission to view this conflict alert');
  }

  return alert;
};

export const acknowledgeConflictAlert = async (
  veterinarianUser,
  conflictAlertId,
  { acknowledgementNote }
) => {
  const alert = await ConflictAlert.findOne({ conflictAlertId });

  if (!alert) {
    throw ApiError.notFound('Conflict alert not found');
  }

  if (String(alert.veterinarian) !== String(veterinarianUser.id)) {
    throw ApiError.forbidden('You can only acknowledge conflict alerts on your own prescriptions');
  }

  if (!acknowledgementNote || !acknowledgementNote.trim()) {
    throw ApiError.badRequest('An acknowledgementNote is required');
  }

  alert.status = CONFLICT_ALERT_STATUS.ACKNOWLEDGED;
  alert.acknowledgedAt = new Date();
  alert.acknowledgedBy = veterinarianUser.id;
  alert.acknowledgementNote = acknowledgementNote.trim();
  await alert.save();

  return alert;
};
