import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';

const clinicClosureSchema = new mongoose.Schema(
  {
    closureId: {
      type: String,
      unique: true,
    },
    clinic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Clinic',
      required: [true, 'Clinic reference is required'],
    },
    veterinarian: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    veterinarianProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Veterinarian',
    },
    startAt: {
      type: Date,
      required: [true, 'startAt is required'],
    },
    endAt: {
      type: Date,
      required: [true, 'endAt is required'],
    },
    reason: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

clinicClosureSchema.pre('save', async function assignClosureId() {
  if (this.closureId) {
    return;
  }

  this.closureId = await generateBusinessId('clinicClosureId', 'CLS');
});

clinicClosureSchema.index({ clinic: 1, startAt: 1, endAt: 1 });
clinicClosureSchema.index({ isActive: 1 });

export const ClinicClosure = mongoose.model('ClinicClosure', clinicClosureSchema);
