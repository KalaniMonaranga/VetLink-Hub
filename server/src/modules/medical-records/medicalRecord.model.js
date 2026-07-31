import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import { RECORD_TYPE_VALUES, DIAGNOSIS_STATUS_VALUES } from '../../shared/constants/medicalRecordTypes.js';
import { MEDICAL_RECORD_STATUS, MEDICAL_RECORD_STATUS_VALUES } from '../../shared/constants/medicalRecordStatuses.js';

const diagnosisSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, required: true },
    status: { type: String, enum: DIAGNOSIS_STATUS_VALUES, required: true },
    notes: { type: String, trim: true },
  },
  { _id: false }
);

const treatmentSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, required: true },
    details: { type: String, trim: true },
  },
  { _id: false }
);

const procedureSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, required: true },
    details: { type: String, trim: true },
  },
  { _id: false }
);

const medicationAdministeredSchema = new mongoose.Schema(
  {
    medicineName: { type: String, trim: true, required: true },
    dose: { type: String, trim: true },
    unit: { type: String, trim: true },
    route: { type: String, trim: true },
    frequency: { type: String, trim: true },
    duration: { type: String, trim: true },
    notes: { type: String, trim: true },
  },
  { _id: false }
);

const attachmentSchema = new mongoose.Schema(
  {
    url: { type: String },
    publicId: { type: String },
    fileName: { type: String },
    fileType: { type: String },
  },
  { _id: false }
);

const medicalRecordSchema = new mongoose.Schema(
  {
    recordId: {
      type: String,
      unique: true,
    },
    pet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pet',
      required: [true, 'Pet reference is required'],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner reference is required'],
    },
    veterinarian: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Veterinarian reference is required'],
    },
    veterinarianProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Veterinarian',
      required: [true, 'Veterinarian profile reference is required'],
    },

    petSnapshot: {
      petId: String,
      name: String,
      species: String,
      breed: String,
      sex: String,
      dateOfBirth: Date,
      microchipNumber: String,
    },

    veterinarianSnapshot: {
      veterinarianId: String,
      firstName: String,
      lastName: String,
      doctorRegistrationNumber: String,
      specialization: String,
      clinicName: String,
    },

    recordType: {
      type: String,
      enum: RECORD_TYPE_VALUES,
      required: [true, 'Record type is required'],
    },

    visitDate: {
      type: Date,
      required: [true, 'Visit date is required'],
    },
    chiefComplaint: { type: String, trim: true },
    symptoms: { type: [String], default: [] },
    examinationFindings: { type: [String], default: [] },

    vitals: {
      temperatureC: { type: Number },
      heartRateBpm: { type: Number },
      respiratoryRateBpm: { type: Number },
      weightKg: { type: Number },
    },

    diagnoses: { type: [diagnosisSchema], default: [] },
    treatments: { type: [treatmentSchema], default: [] },
    procedures: { type: [procedureSchema], default: [] },
    medicationsAdministered: { type: [medicationAdministeredSchema], default: [] },

    allergiesObserved: { type: [String], default: [] },
    clinicalNotes: { type: String, trim: true },
    followUpInstructions: { type: String, trim: true },
    nextReviewDate: { type: Date },

    clinicSnapshot: {
      clinicName: String,
      address: String,
    },

    attachments: { type: [attachmentSchema], default: [] },

    status: {
      type: String,
      enum: MEDICAL_RECORD_STATUS_VALUES,
      default: MEDICAL_RECORD_STATUS.DRAFT,
    },

    signedAt: { type: Date },
    signedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    contentHash: { type: String },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

medicalRecordSchema.pre('save', async function assignRecordId() {
  if (this.recordId) {
    return;
  }

  this.recordId = await generateBusinessId('medicalRecordId', 'MED');
});

medicalRecordSchema.index({ pet: 1, visitDate: -1 });
medicalRecordSchema.index({ veterinarian: 1, createdAt: -1 });
medicalRecordSchema.index({ status: 1 });
medicalRecordSchema.index({ owner: 1 });

export const MedicalRecord = mongoose.model('MedicalRecord', medicalRecordSchema);
