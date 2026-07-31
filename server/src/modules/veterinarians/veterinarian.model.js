import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import {
  VERIFICATION_STATUS,
  VERIFICATION_STATUS_VALUES,
} from '../../shared/constants/verificationStatuses.js';

const veterinarianSchema = new mongoose.Schema(
  {
    veterinarianId: {
      type: String,
      unique: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      unique: true,
    },
    doctorRegistrationNumber: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    nic: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    qualifications: {
      type: [String],
      default: [],
    },
    specialization: {
      type: String,
      trim: true,
    },
    yearsOfExperience: {
      type: Number,
      min: 0,
    },
    phone: {
      type: String,
      trim: true,
    },
    clinicName: {
      type: String,
      trim: true,
    },
    clinicAddress: {
      type: String,
      trim: true,
    },
    verificationStatus: {
      type: String,
      enum: VERIFICATION_STATUS_VALUES,
      default: VERIFICATION_STATUS.PENDING,
    },
    submittedAt: {
      type: Date,
    },
    reviewedAt: {
      type: Date,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    rejectionReason: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

veterinarianSchema.pre('save', async function assignVeterinarianId() {
  if (this.veterinarianId) {
    return;
  }

  this.veterinarianId = await generateBusinessId('veterinarianId', 'VET');
});

export const Veterinarian = mongoose.model('Veterinarian', veterinarianSchema);
