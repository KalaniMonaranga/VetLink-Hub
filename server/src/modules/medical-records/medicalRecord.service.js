import { MedicalRecord } from './medicalRecord.model.js';
import { MedicalRecordAmendment } from './medicalRecordAmendment.model.js';
import { Pet } from '../pets/pet.model.js';
import { User } from '../users/user.model.js';
import { ApiError } from '../../core/ApiError.js';
import { createRecordHash } from '../../shared/helpers/createRecordHash.js';
import { MEDICAL_RECORD_STATUS } from '../../shared/constants/medicalRecordStatuses.js';
import { findValidAccessGrant } from '../pet-access/petAccessGrant.service.js';

const CLINICAL_HASH_FIELDS = [
  'recordId',
  'pet',
  'owner',
  'veterinarian',
  'recordType',
  'visitDate',
  'chiefComplaint',
  'symptoms',
  'examinationFindings',
  'vitals',
  'diagnoses',
  'treatments',
  'procedures',
  'medicationsAdministered',
  'allergiesObserved',
  'clinicalNotes',
  'followUpInstructions',
  'nextReviewDate',
];

const findPetByBusinessId = async (petId) => {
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

const findActiveRecordOrThrow = async (recordId) => {
  const record = await MedicalRecord.findOne({ recordId, isDeleted: false });
  if (!record) {
    throw ApiError.notFound('Medical record not found');
  }
  return record;
};

export const createMedicalRecord = async (veterinarianUser, veterinarianProfile, petId, data) => {
  const pet = await findPetByBusinessId(petId);
  await requireValidGrant(pet._id, veterinarianUser.id);

  const veterinarianAccount = await User.findById(veterinarianUser.id);

  const record = await MedicalRecord.create({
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
      sex: pet.sex,
      dateOfBirth: pet.dateOfBirth,
      microchipNumber: pet.microchipNumber,
    },
    veterinarianSnapshot: {
      veterinarianId: veterinarianProfile.veterinarianId,
      firstName: veterinarianAccount?.firstName,
      lastName: veterinarianAccount?.lastName,
      doctorRegistrationNumber: veterinarianProfile.doctorRegistrationNumber,
      specialization: veterinarianProfile.specialization,
      clinicName: veterinarianProfile.clinicName,
    },
  });

  return record;
};

export const listMedicalRecordsForPet = async (requestingUser, petId) => {
  const pet = await Pet.findOne({ petId, isActive: true });
  if (!pet) {
    throw ApiError.notFound('Pet not found');
  }

  if (requestingUser.role === 'owner') {
    if (String(pet.owner) !== String(requestingUser.id)) {
      throw ApiError.notFound('Pet not found');
    }
  } else if (requestingUser.role === 'veterinarian') {
    await requireValidGrant(pet._id, requestingUser.id);
  } else {
    throw ApiError.forbidden('You do not have permission to view medical records');
  }

  return MedicalRecord.find({ pet: pet._id, isDeleted: false }).sort({ visitDate: -1 });
};

export const getMedicalRecordById = async (requestingUser, recordId) => {
  const record = await findActiveRecordOrThrow(recordId);

  if (requestingUser.role === 'owner') {
    if (String(record.owner) !== String(requestingUser.id)) {
      throw ApiError.notFound('Medical record not found');
    }
  } else if (requestingUser.role === 'veterinarian') {
    await requireValidGrant(record.pet, requestingUser.id);
  } else {
    throw ApiError.forbidden('You do not have permission to view this medical record');
  }

  return record;
};

export const updateMedicalRecord = async (veterinarianUser, recordId, updates) => {
  const record = await findActiveRecordOrThrow(recordId);

  if (String(record.veterinarian) !== String(veterinarianUser.id)) {
    throw ApiError.forbidden('You can only update medical records you created');
  }

  if (record.status !== MEDICAL_RECORD_STATUS.DRAFT) {
    throw ApiError.forbidden('Only draft records can be updated');
  }

  await requireValidGrant(record.pet, veterinarianUser.id);

  Object.assign(record, updates);
  await record.save();

  return record;
};

export const softDeleteMedicalRecord = async (veterinarianUser, recordId) => {
  const record = await findActiveRecordOrThrow(recordId);

  if (String(record.veterinarian) !== String(veterinarianUser.id)) {
    throw ApiError.forbidden('You can only delete medical records you created');
  }

  if (record.status !== MEDICAL_RECORD_STATUS.DRAFT) {
    throw ApiError.forbidden('Only draft records can be deleted');
  }

  record.isDeleted = true;
  await record.save();

  return record;
};

export const signMedicalRecord = async (veterinarianUser, recordId) => {
  const record = await findActiveRecordOrThrow(recordId);

  if (String(record.veterinarian) !== String(veterinarianUser.id)) {
    throw ApiError.forbidden('You can only sign medical records you created');
  }

  if (record.status !== MEDICAL_RECORD_STATUS.DRAFT) {
    throw ApiError.forbidden('Only draft records can be signed');
  }

  await requireValidGrant(record.pet, veterinarianUser.id);

  const missingFields = [];
  if (!record.chiefComplaint) missingFields.push('chiefComplaint');
  if (!record.diagnoses || record.diagnoses.length === 0) missingFields.push('diagnoses');
  if (!record.clinicalNotes) missingFields.push('clinicalNotes');

  if (missingFields.length > 0) {
    throw ApiError.badRequest(
      'Cannot sign an incomplete medical record',
      missingFields.map((field) => `${field} is required before signing`)
    );
  }

  const signedAt = new Date();
  const signedBy = veterinarianUser.id;

  const plainRecord = record.toObject();
  const hashPayload = CLINICAL_HASH_FIELDS.reduce((acc, field) => {
    acc[field] = plainRecord[field];
    return acc;
  }, {});
  hashPayload.signedAt = signedAt;
  hashPayload.signedBy = signedBy;

  record.status = MEDICAL_RECORD_STATUS.SIGNED;
  record.signedAt = signedAt;
  record.signedBy = signedBy;
  record.contentHash = createRecordHash(hashPayload);

  await record.save();

  return record;
};

export const createAmendment = async (veterinarianUser, veterinarianProfile, recordId, data) => {
  const record = await findActiveRecordOrThrow(recordId);

  if (record.status !== MEDICAL_RECORD_STATUS.SIGNED) {
    throw ApiError.badRequest('Amendments can only be created for signed medical records');
  }

  await requireValidGrant(record.pet, veterinarianUser.id);

  const { reason, correctionSummary, correctedFields } = data;

  const amendmentPayload = {
    medicalRecord: record._id,
    originalRecordId: record.recordId,
    reason,
    correctionSummary,
    correctedFields,
    createdBy: veterinarianUser.id,
    veterinarianProfile: veterinarianProfile._id,
  };

  const contentHash = createRecordHash(amendmentPayload);

  const amendment = await MedicalRecordAmendment.create({
    ...amendmentPayload,
    contentHash,
  });

  return amendment;
};

export const listAmendmentsForRecord = async (requestingUser, recordId) => {
  const record = await findActiveRecordOrThrow(recordId);

  if (requestingUser.role === 'owner') {
    if (String(record.owner) !== String(requestingUser.id)) {
      throw ApiError.notFound('Medical record not found');
    }
  } else if (requestingUser.role === 'veterinarian') {
    await requireValidGrant(record.pet, requestingUser.id);
  } else {
    throw ApiError.forbidden('You do not have permission to view amendments');
  }

  const amendments = await MedicalRecordAmendment.find({ medicalRecord: record._id }).sort({
    createdAt: -1,
  });

  return { record, amendments };
};
