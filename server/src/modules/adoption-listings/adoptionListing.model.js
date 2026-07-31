import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import { ADOPTION_LISTING_STATUS, ADOPTION_LISTING_STATUS_VALUES } from '../../shared/constants/adoptionStatuses.js';

const SPECIES_VALUES = ['dog', 'cat', 'bird', 'rabbit', 'other'];
const SEX_VALUES = ['male', 'female', 'unknown'];

const adoptionListingSchema = new mongoose.Schema(
  {
    adoptionListingId: {
      type: String,
      unique: true,
    },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: [true, 'Provider reference is required'] },
    providerProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: [true, 'Provider profile reference is required'] },

    petName: { type: String, trim: true },
    species: { type: String, enum: SPECIES_VALUES },
    breed: { type: String, trim: true },
    sex: { type: String, enum: SEX_VALUES, default: 'unknown' },
    estimatedDateOfBirth: { type: Date },
    colour: { type: String, trim: true },
    description: { type: String, trim: true },

    vaccinationSummary: { type: String, trim: true },
    healthNotes: { type: String, trim: true },
    temperament: { type: String, trim: true },
    specialCareNeeds: { type: String, trim: true },

    adoptionFee: {
      amount: { type: Number, min: 0 },
      currency: { type: String, default: 'LKR' },
    },

    location: {
      city: { type: String, trim: true },
      district: { type: String, trim: true },
    },

    images: {
      type: [
        {
          url: { type: String },
          publicId: { type: String },
          _id: false,
        },
      ],
      default: [],
    },

    status: {
      type: String,
      enum: ADOPTION_LISTING_STATUS_VALUES,
      default: ADOPTION_LISTING_STATUS.DRAFT,
    },
    publishedAt: { type: Date },
    reservedAt: { type: Date },
    adoptedAt: { type: Date },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

adoptionListingSchema.pre('save', async function assignAdoptionListingId() {
  if (this.adoptionListingId) {
    return;
  }

  this.adoptionListingId = await generateBusinessId('adoptionListingId', 'ADP');
});

adoptionListingSchema.index({ provider: 1 });
adoptionListingSchema.index({ species: 1 });
adoptionListingSchema.index({ status: 1 });
adoptionListingSchema.index({ 'location.city': 1 });
adoptionListingSchema.index({ 'location.district': 1 });
adoptionListingSchema.index({ 'adoptionFee.amount': 1 });
adoptionListingSchema.index({ createdAt: 1 });

export const AdoptionListing = mongoose.model('AdoptionListing', adoptionListingSchema);
