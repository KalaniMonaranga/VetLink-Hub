import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import { SERVICE_CATEGORY_VALUES, SUPPORTED_SPECIES_VALUES, PRICING_UNIT_VALUES } from '../../shared/constants/marketplaceCategories.js';
import { SERVICE_LISTING_STATUS, SERVICE_LISTING_STATUS_VALUES } from '../../shared/constants/serviceBookingStatuses.js';

const serviceListingSchema = new mongoose.Schema(
  {
    serviceListingId: {
      type: String,
      unique: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Provider reference is required'],
    },
    providerProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Provider',
      required: [true, 'Provider profile reference is required'],
    },

    title: { type: String, trim: true },
    category: {
      type: String,
      enum: SERVICE_CATEGORY_VALUES,
    },
    description: { type: String, trim: true },

    supportedSpecies: {
      type: [String],
      enum: SUPPORTED_SPECIES_VALUES,
      default: [],
    },

    price: {
      amount: { type: Number, min: 0 },
      currency: { type: String, default: 'LKR' },
      pricingUnit: { type: String, enum: PRICING_UNIT_VALUES, default: 'fixed' },
    },

    durationMinutes: { type: Number, min: 0 },

    serviceLocation: {
      atProviderLocation: { type: Boolean, default: true },
      homeVisitAvailable: { type: Boolean, default: false },
      onlineAvailable: { type: Boolean, default: false },
    },

    address: {
      addressLine1: { type: String, trim: true },
      addressLine2: { type: String, trim: true },
      city: { type: String, trim: true },
      district: { type: String, trim: true },
      postalCode: { type: String, trim: true },
      country: { type: String, trim: true, default: 'Sri Lanka' },
    },

    location: {
      type: {
        type: String,
        enum: ['Point'],
      },
      coordinates: {
        type: [Number],
        validate: {
          validator: (coords) =>
            !coords ||
            coords.length === 0 ||
            (coords.length === 2 &&
              coords[0] >= -180 &&
              coords[0] <= 180 &&
              coords[1] >= -90 &&
              coords[1] <= 90),
          message: 'location.coordinates must be [longitude, latitude] within valid ranges',
        },
      },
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

    availabilityNotes: { type: String, trim: true },

    status: {
      type: String,
      enum: SERVICE_LISTING_STATUS_VALUES,
      default: SERVICE_LISTING_STATUS.DRAFT,
    },
    rejectionReason: { type: String, trim: true },
    publishedAt: { type: Date },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

serviceListingSchema.pre('save', async function assignServiceListingId() {
  if (this.serviceListingId) {
    return;
  }

  this.serviceListingId = await generateBusinessId('serviceListingId', 'SRV');
});

serviceListingSchema.index({ provider: 1 });
serviceListingSchema.index({ category: 1 });
serviceListingSchema.index({ supportedSpecies: 1 });
serviceListingSchema.index({ status: 1 });
serviceListingSchema.index({ 'price.amount': 1 });
serviceListingSchema.index({ 'address.city': 1 });
serviceListingSchema.index({ 'address.district': 1 });
serviceListingSchema.index({ location: '2dsphere' });
serviceListingSchema.index({ createdAt: 1 });

export const ServiceListing = mongoose.model('ServiceListing', serviceListingSchema);
