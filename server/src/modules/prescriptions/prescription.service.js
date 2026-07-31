import mongoose from 'mongoose';
import { Prescription } from './prescription.model.js';
import { ConflictAlert } from '../conflict-alerts/conflictAlert.model.js';
import { Pet } from '../pets/pet.model.js';
import { User } from '../users/user.model.js';
import { ApiError } from '../../core/ApiError.js';
import { createRecordHash } from '../../shared/helpers/createRecordHash.js';
import { findValidAccessGrant } from '../pet-access/petAccessGrant.service.js';
import { runConflictDetection } from '../conflict-detector/conflictDetector.service.js';
import { PRESCRIPTION_STATUS } from '../../shared/constants/prescriptionStatuses.js';
import { CONFLICT_SEVERITY } from '../../shared/constants/conflictSeverities.js';
import { CONFLICT_ALERT_STATUS } from '../../shared/constants/conflictTypes.js';

const CLINICAL_HASH_FIELDS = [
  'prescriptionId',
  'pet',
  'owner',
  'veterinarian',
  'items',
  'prescribedDate',
  'startDate',
  'endDate',
  'clinicalReason',
  'veterinarianNotes',
];

const findAnyActivePet = async (petId) => {
  const pet = await Pet.findOne({ petId, isActive: true });
  if (!pet) {
    throw ApiError.notFound('Pet not found');
  }
  return pet;
};

const findOwnedActivePet = async (petId, ownerId) => {
  const pet = await Pet.findOne({ petId, owner: ownerId, isActive: true });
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

const findActivePrescriptionOrThrow = async (prescriptionId) => {
  const prescription = await Prescription.findOne({ prescriptionId, isDeleted: false });
  if (!prescription) {
    throw ApiError.notFound('Prescription not found');
  }
  return prescription;
};

const persistConflictAlerts = async (rawAlerts, prescriptionId) => {
  const created = [];
  for (const alert of rawAlerts) {
    const saved = await ConflictAlert.create({ ...alert, prescription: prescriptionId });
    created.push(saved);
  }
  return created;
};

export const checkConflictsForItems = async (veterinarianUser, petId, items) => {
  const pet = await findAnyActivePet(petId);
  await requireValidGrant(pet._id, veterinarianUser.id);

  return runConflictDetection({
    pet,
    ownerId: pet.owner,
    veterinarianId: veterinarianUser.id,
    items,
  });
};

export const createPrescription = async (veterinarianUser, veterinarianProfile, petId, data) => {
  const pet = await findAnyActivePet(petId);
  await requireValidGrant(pet._id, veterinarianUser.id);

  const veterinarianAccount = await User.findById(veterinarianUser.id);

  const prescription = await Prescription.create({
    ...data,
    pet: pet._id,
    owner: pet.owner,
    veterinarian: veterinarianUser.id,
    veterinarianProfile: veterinarianProfile._id,
    petSnapshot: {
      petId: pet.petId,
      name: pet.name,
      species: pet.species,
      breed: pet.breed,
      ownerReportedAllergies: pet.ownerReportedAllergies,
      ownerReportedConditions: pet.ownerReportedConditions,
    },
    veterinarianSnapshot: {
      veterinarianId: veterinarianProfile.veterinarianId,
      firstName: veterinarianAccount?.firstName,
      lastName: veterinarianAccount?.lastName,
      doctorRegistrationNumber: veterinarianProfile.doctorRegistrationNumber,
      clinicName: veterinarianProfile.clinicName,
    },
  });

  const detectionResult = await runConflictDetection({
    pet,
    ownerId: pet.owner,
    veterinarianId: veterinarianUser.id,
    items: prescription.items,
  });

  const savedAlerts = await persistConflictAlerts(detectionResult.alerts, prescription._id);

  prescription.conflictCheck = {
    checkedAt: new Date(),
    ruleVersionsUsed: detectionResult.rulesUsed,
    totalAlerts: detectionResult.summary.totalAlerts,
    highestSeverity: detectionResult.summary.highestSeverity,
    hasCriticalConflict: detectionResult.summary.hasCriticalConflict,
  };
  await prescription.save();

  return { prescription, alerts: savedAlerts };
};

export const recheckConflicts = async (veterinarianUser, prescriptionId) => {
  const prescription = await findActivePrescriptionOrThrow(prescriptionId);

  if (String(prescription.veterinarian) !== String(veterinarianUser.id)) {
    throw ApiError.forbidden('You can only recheck conflicts on your own prescriptions');
  }

  await requireValidGrant(prescription.pet, veterinarianUser.id);

  const pet = await Pet.findById(prescription.pet);

  const detectionResult = await runConflictDetection({
    pet,
    ownerId: prescription.owner,
    veterinarianId: veterinarianUser.id,
    items: prescription.items,
  });

  const savedAlerts = await persistConflictAlerts(detectionResult.alerts, prescription._id);

  prescription.conflictCheck = {
    checkedAt: new Date(),
    ruleVersionsUsed: detectionResult.rulesUsed,
    totalAlerts: detectionResult.summary.totalAlerts,
    highestSeverity: detectionResult.summary.highestSeverity,
    hasCriticalConflict: detectionResult.summary.hasCriticalConflict,
  };
  await prescription.save();

  return { prescription, alerts: savedAlerts };
};

export const listPrescriptionsForPet = async (requestingUser, petId) => {
  let pet;

  if (requestingUser.role === 'owner') {
    pet = await findOwnedActivePet(petId, requestingUser.id);
  } else if (requestingUser.role === 'veterinarian') {
    pet = await findAnyActivePet(petId);
    await requireValidGrant(pet._id, requestingUser.id);
  } else {
    throw ApiError.forbidden('You do not have permission to view prescriptions');
  }

  return Prescription.find({ pet: pet._id, isDeleted: false }).sort({ prescribedDate: -1 });
};

export const getPrescriptionById = async (requestingUser, prescriptionId) => {
  const prescription = await findActivePrescriptionOrThrow(prescriptionId);

  if (requestingUser.role === 'owner') {
    if (String(prescription.owner) !== String(requestingUser.id)) {
      throw ApiError.notFound('Prescription not found');
    }
  } else if (requestingUser.role === 'veterinarian') {
    await requireValidGrant(prescription.pet, requestingUser.id);
  } else {
    throw ApiError.forbidden('You do not have permission to view this prescription');
  }

  return prescription;
};

export const updatePrescription = async (veterinarianUser, prescriptionId, updates) => {
  const prescription = await findActivePrescriptionOrThrow(prescriptionId);

  if (String(prescription.veterinarian) !== String(veterinarianUser.id)) {
    throw ApiError.forbidden('You can only update prescriptions you created');
  }

  if (prescription.status !== PRESCRIPTION_STATUS.DRAFT) {
    throw ApiError.forbidden('Only draft prescriptions can be updated');
  }

  await requireValidGrant(prescription.pet, veterinarianUser.id);

  Object.assign(prescription, updates);
  await prescription.save();

  return prescription;
};

export const signPrescription = async (veterinarianUser, prescriptionId, { acknowledgementNote, overrideReason } = {}) => {
  const prescription = await findActivePrescriptionOrThrow(prescriptionId);

  if (String(prescription.veterinarian) !== String(veterinarianUser.id)) {
    throw ApiError.forbidden('You can only sign prescriptions you created');
  }

  if (prescription.status !== PRESCRIPTION_STATUS.DRAFT) {
    throw ApiError.forbidden('Only draft prescriptions can be signed');
  }

  if (!prescription.items || prescription.items.length === 0) {
    throw ApiError.badRequest('A prescription must contain at least one medication item before signing');
  }

  await requireValidGrant(prescription.pet, veterinarianUser.id);

  const pet = await Pet.findById(prescription.pet);

  const detectionResult = await runConflictDetection({
    pet,
    ownerId: prescription.owner,
    veterinarianId: veterinarianUser.id,
    items: prescription.items,
  });

  const savedAlerts = await persistConflictAlerts(detectionResult.alerts, prescription._id);

  const conflictCheckSnapshot = {
    checkedAt: new Date(),
    ruleVersionsUsed: detectionResult.rulesUsed,
    totalAlerts: detectionResult.summary.totalAlerts,
    highestSeverity: detectionResult.summary.highestSeverity,
    hasCriticalConflict: detectionResult.summary.hasCriticalConflict,
  };

  const criticalAlerts = savedAlerts.filter((alert) => alert.severity === CONFLICT_SEVERITY.CRITICAL);

  if (criticalAlerts.length > 0) {
    if (!acknowledgementNote || !acknowledgementNote.trim() || !overrideReason || !overrideReason.trim()) {
      prescription.conflictCheck = conflictCheckSnapshot;
      await prescription.save();

      throw ApiError.badRequest(
        'Cannot sign: critical conflict alerts require acknowledgement, an acknowledgement note, and an override reason',
        criticalAlerts.map((alert) => `${alert.conflictAlertId}: ${alert.title}`)
      );
    }
  }

  const signedAt = new Date();
  const signedBy = veterinarianUser.id;

  const plainPrescription = prescription.toObject();
  const hashPayload = CLINICAL_HASH_FIELDS.reduce((acc, field) => {
    acc[field] = plainPrescription[field];
    return acc;
  }, {});
  hashPayload.signedAt = signedAt;
  hashPayload.signedBy = signedBy;

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const now = new Date();

      for (const alert of criticalAlerts) {
        alert.status = CONFLICT_ALERT_STATUS.ACKNOWLEDGED;
        alert.acknowledgedAt = now;
        alert.acknowledgedBy = veterinarianUser.id;
        alert.acknowledgementNote = acknowledgementNote.trim();
        await alert.save({ session });
      }

      if (criticalAlerts.length > 0) {
        prescription.overrideReason = overrideReason.trim();
      }

      prescription.status = PRESCRIPTION_STATUS.SIGNED;
      prescription.signedAt = signedAt;
      prescription.signedBy = signedBy;
      prescription.contentHash = createRecordHash(hashPayload);
      prescription.acknowledgedConflictAlerts = criticalAlerts.map((alert) => alert._id);
      prescription.conflictCheck = conflictCheckSnapshot;

      await prescription.save({ session });
    });
  } finally {
    await session.endSession();
  }

  return prescription;
};

export const cancelPrescription = async (veterinarianUser, prescriptionId, cancellationReason) => {
  const prescription = await findActivePrescriptionOrThrow(prescriptionId);

  if (String(prescription.veterinarian) !== String(veterinarianUser.id)) {
    throw ApiError.forbidden('You can only cancel prescriptions you signed');
  }

  if (prescription.status !== PRESCRIPTION_STATUS.SIGNED) {
    throw ApiError.badRequest('Only signed prescriptions can be cancelled');
  }

  prescription.status = PRESCRIPTION_STATUS.CANCELLED;
  prescription.cancelledAt = new Date();
  prescription.cancellationReason = cancellationReason.trim();
  await prescription.save();

  return prescription;
};

export const softDeletePrescription = async (veterinarianUser, prescriptionId) => {
  const prescription = await findActivePrescriptionOrThrow(prescriptionId);

  if (String(prescription.veterinarian) !== String(veterinarianUser.id)) {
    throw ApiError.forbidden('You can only delete prescriptions you created');
  }

  if (prescription.status !== PRESCRIPTION_STATUS.DRAFT) {
    throw ApiError.forbidden('Only draft prescriptions can be deleted');
  }

  prescription.isDeleted = true;
  await prescription.save();

  return prescription;
};
