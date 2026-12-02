import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import {
  VERIFICATION_STATUS,
  VERIFICATION_STATUS_VALUES,
} from '../../shared/constants/verificationStatuses.js';

export const LOCATION_VISIBILITY = {
  EXACT: 'exact',
  APPROXIMATE: 'approximate',
  HIDDEN: 'hidden',
};

export const LOCATION_VISIBILITY_VALUES = Object.values(LOCATION_VISIBILITY);

const PROVIDER_TYPE_VALUES = [
  'adoption_center',
  'caretaker',
  'daycare',
  'boarding',
  'grooming',
  'trainer',
  'transport',
  'pet_store',
];

const providerSchema = new mongoose.Schema(
  {
    providerId: {
      type: String,
      unique: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      unique: true,
    },
    businessName: {
      type: String,
      required: [true, 'Business name is required'],
      trim: true,
    },
    providerType: {
      type: String,
      enum: PROVIDER_TYPE_VALUES,
      required: [true, 'Provider type is required'],
    },
    registrationNumber: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    description: {
      type: String,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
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
    locationVisibility: {
      type: String,
      enum: LOCATION_VISIBILITY_VALUES,
      default: LOCATION_VISIBILITY.EXACT,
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
    // Bumped inside the service-booking creation transaction to force a
    // genuine write-write conflict between two concurrent booking
    // attempts for the same provider. MongoDB transactions only guarantee
    // serializability for documents actually written to, so a read-then-
    // insert overlap check alone cannot be trusted under concurrency —
    // this counter gives the transaction something real to conflict on,
    // which session.withTransaction() then safely retries.
    bookingLockVersion: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

providerSchema.pre('save', async function assignProviderId() {
  if (this.providerId) {
    return;
  }

  this.providerId = await generateBusinessId('providerId', 'PRO');
});

providerSchema.index({ location: '2dsphere' });

export const Provider = mongoose.model('Provider', providerSchema);
