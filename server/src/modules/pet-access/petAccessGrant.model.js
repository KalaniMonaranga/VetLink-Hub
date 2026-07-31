import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import {
  ACCESS_GRANT_STATUS,
  ACCESS_GRANT_STATUS_VALUES,
} from '../../shared/constants/medicalRecordStatuses.js';

const petAccessGrantSchema = new mongoose.Schema(
  {
    accessGrantId: {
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
    status: {
      type: String,
      enum: ACCESS_GRANT_STATUS_VALUES,
      default: ACCESS_GRANT_STATUS.ACTIVE,
    },
    grantedAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: [true, 'Access grant must have an expiry date'],
    },
    revokedAt: {
      type: Date,
    },
    revokedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

petAccessGrantSchema.pre('save', async function assignAccessGrantId() {
  if (this.accessGrantId) {
    return;
  }

  this.accessGrantId = await generateBusinessId('accessGrantId', 'PAG');
});

petAccessGrantSchema.index({ pet: 1, veterinarian: 1, status: 1 });
petAccessGrantSchema.index({ owner: 1 });
petAccessGrantSchema.index({ expiresAt: 1 });

export const PetAccessGrant = mongoose.model('PetAccessGrant', petAccessGrantSchema);
