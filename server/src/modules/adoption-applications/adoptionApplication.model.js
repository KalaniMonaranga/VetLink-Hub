import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import {
  ADOPTION_APPLICATION_STATUS,
  ADOPTION_APPLICATION_STATUS_VALUES,
  ACTIVE_APPLICATION_STATUSES,
} from '../../shared/constants/adoptionStatuses.js';

const adoptionApplicationSchema = new mongoose.Schema(
  {
    adoptionApplicationId: {
      type: String,
      unique: true,
    },
    adoptionListing: { type: mongoose.Schema.Types.ObjectId, ref: 'AdoptionListing', required: [true, 'Adoption listing reference is required'] },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: [true, 'Provider reference is required'] },
    providerProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: [true, 'Provider profile reference is required'] },
    applicant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: [true, 'Applicant reference is required'] },

    applicantSnapshot: {
      firstName: String,
      lastName: String,
      phone: String,
      email: String,
    },

    answers: {
      livingSituation: { type: String, trim: true },
      hasOtherPets: { type: Boolean },
      otherPetsDetails: { type: String, trim: true },
      experienceWithPets: { type: String, trim: true },
      reasonForAdoption: { type: String, trim: true },
      carePlan: { type: String, trim: true },
    },

    status: {
      type: String,
      enum: ADOPTION_APPLICATION_STATUS_VALUES,
      default: ADOPTION_APPLICATION_STATUS.SUBMITTED,
    },

    submittedAt: { type: Date, default: Date.now },
    reviewedAt: { type: Date },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rejectionReason: { type: String, trim: true },
    withdrawnAt: { type: Date },
  },
  { timestamps: true }
);

adoptionApplicationSchema.pre('save', async function assignAdoptionApplicationId() {
  if (this.adoptionApplicationId) {
    return;
  }

  this.adoptionApplicationId = await generateBusinessId('adoptionApplicationId', 'ADA');
});

adoptionApplicationSchema.index({ adoptionListing: 1 });
adoptionApplicationSchema.index({ applicant: 1 });
adoptionApplicationSchema.index({ provider: 1 });
adoptionApplicationSchema.index({ status: 1 });

// Enforces "one active application per applicant per listing" at the
// database level, closing a race where two concurrent submissions could
// both pass the service layer's findOne-then-create duplicate check before
// either had committed. Partial so a withdrawn/rejected application never
// blocks a legitimate resubmission — only SUBMITTED/UNDER_REVIEW count.
adoptionApplicationSchema.index(
  { adoptionListing: 1, applicant: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ACTIVE_APPLICATION_STATUSES } } }
);

export const AdoptionApplication = mongoose.model('AdoptionApplication', adoptionApplicationSchema);
