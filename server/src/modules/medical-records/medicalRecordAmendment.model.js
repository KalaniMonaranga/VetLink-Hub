import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';

const medicalRecordAmendmentSchema = new mongoose.Schema(
  {
    amendmentId: {
      type: String,
      unique: true,
    },
    medicalRecord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MedicalRecord',
      required: [true, 'Medical record reference is required'],
    },
    originalRecordId: {
      type: String,
      required: [true, 'Original record ID is required'],
    },
    reason: {
      type: String,
      required: [true, 'Amendment reason is required'],
      trim: true,
    },
    correctionSummary: {
      type: String,
      required: [true, 'Correction summary is required'],
      trim: true,
    },
    correctedFields: {
      type: mongoose.Schema.Types.Mixed,
      required: [true, 'Corrected fields are required'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator reference is required'],
    },
    veterinarianProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Veterinarian',
      required: [true, 'Veterinarian profile reference is required'],
    },
    contentHash: {
      type: String,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

medicalRecordAmendmentSchema.pre('save', async function assignAmendmentId() {
  if (this.amendmentId) {
    return;
  }

  this.amendmentId = await generateBusinessId('amendmentId', 'AMD');
});

medicalRecordAmendmentSchema.index({ medicalRecord: 1, createdAt: -1 });

export const MedicalRecordAmendment = mongoose.model(
  'MedicalRecordAmendment',
  medicalRecordAmendmentSchema
);
