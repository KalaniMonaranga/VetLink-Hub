import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import {
  VACCINATION_SOURCE_VALUES,
  VACCINATION_VERIFICATION_STATUS,
  VACCINATION_VERIFICATION_STATUS_VALUES,
} from '../../shared/constants/vaccinationStatuses.js';

const vaccinationSchema = new mongoose.Schema(
  {
    vaccinationId: {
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
    },
    veterinarianProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Veterinarian',
    },

    vaccineName: {
      type: String,
      required: [true, 'Vaccine name is required'],
      trim: true,
    },
    vaccineCode: { type: String, trim: true },
    manufacturer: { type: String, trim: true },
    batchNumber: { type: String, trim: true },
    administeredDate: {
      type: Date,
      required: [true, 'Administered date is required'],
    },
    nextDueDate: { type: Date },
    doseNumber: { type: Number, min: 1 },
    administrationRoute: { type: String, trim: true },
    clinicName: { type: String, trim: true },
    notes: { type: String, trim: true },

    source: {
      type: String,
      enum: VACCINATION_SOURCE_VALUES,
      required: [true, 'Source is required'],
    },

    verificationStatus: {
      type: String,
      enum: VACCINATION_VERIFICATION_STATUS_VALUES,
      default: VACCINATION_VERIFICATION_STATUS.UNVERIFIED,
    },

    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    verifiedAt: {
      type: Date,
    },

    relatedMedicalRecord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MedicalRecord',
    },

    createdByUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator reference is required'],
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

vaccinationSchema.pre('save', async function assignVaccinationId() {
  if (this.vaccinationId) {
    return;
  }

  this.vaccinationId = await generateBusinessId('vaccinationId', 'VAC');
});

vaccinationSchema.index({ pet: 1, administeredDate: -1 });
vaccinationSchema.index({ pet: 1, vaccineCode: 1 });
vaccinationSchema.index({ nextDueDate: 1 });
vaccinationSchema.index({ owner: 1 });
vaccinationSchema.index({ veterinarian: 1 });

export const Vaccination = mongoose.model('Vaccination', vaccinationSchema);
