import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import { CLINIC_SERVICE_VALUES, SUPPORTED_SPECIES_VALUES } from '../../shared/constants/clinicServices.js';
import {
  CLINIC_OPERATIONAL_STATUS,
  CLINIC_OPERATIONAL_STATUS_VALUES,
  CLINIC_CAPACITY_STATUS,
  CLINIC_CAPACITY_STATUS_VALUES,
  CLINIC_VERIFICATION_STATUS,
  CLINIC_VERIFICATION_STATUS_VALUES,
  DAY_OF_WEEK_VALUES,
} from '../../shared/constants/clinicStatuses.js';

const openingHoursSchema = new mongoose.Schema(
  {
    dayOfWeek: { type: String, enum: DAY_OF_WEEK_VALUES, required: true },
    isClosed: { type: Boolean, default: false },
    openTime: { type: String, trim: true },
    closeTime: { type: String, trim: true },
  },
  { _id: false }
);

const clinicSchema = new mongoose.Schema(
  {
    clinicId: {
      type: String,
      unique: true,
    },
    name: {
      type: String,
      required: [true, 'Clinic name is required'],
      trim: true,
    },
    registrationNumber: {
      type: String,
      required: [true, 'Registration number is required'],
      unique: true,
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'createdBy is required'],
    },
    managerVeterinarian: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Veterinarian',
    },
    phone: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    description: { type: String, trim: true },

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

    supportedSpecies: {
      type: [String],
      enum: SUPPORTED_SPECIES_VALUES,
      default: [],
    },
    services: {
      type: [String],
      enum: CLINIC_SERVICE_VALUES,
      default: [],
    },
    openingHours: {
      type: [openingHoursSchema],
      default: [],
    },
    is24Hours: {
      type: Boolean,
      default: false,
    },
    emergencyAvailable: {
      type: Boolean,
      default: false,
    },

    operationalStatus: {
      type: String,
      enum: CLINIC_OPERATIONAL_STATUS_VALUES,
      default: CLINIC_OPERATIONAL_STATUS.OPEN,
    },
    capacityStatus: {
      type: String,
      enum: CLINIC_CAPACITY_STATUS_VALUES,
      default: CLINIC_CAPACITY_STATUS.AVAILABLE,
    },
    averageResponseMinutes: {
      type: Number,
      min: 0,
    },

    verificationStatus: {
      type: String,
      enum: CLINIC_VERIFICATION_STATUS_VALUES,
      default: CLINIC_VERIFICATION_STATUS.PENDING,
    },
    submittedAt: { type: Date },
    reviewedAt: { type: Date },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rejectionReason: { type: String, trim: true },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

clinicSchema.pre('save', async function assignClinicId() {
  if (this.clinicId) {
    return;
  }

  this.clinicId = await generateBusinessId('clinicId', 'CLI');
});

clinicSchema.index({ location: '2dsphere' });
clinicSchema.index({ verificationStatus: 1 });
clinicSchema.index({ operationalStatus: 1 });
clinicSchema.index({ emergencyAvailable: 1 });
clinicSchema.index({ services: 1 });
clinicSchema.index({ supportedSpecies: 1 });
clinicSchema.index({ 'address.city': 1 });
clinicSchema.index({ 'address.district': 1 });

export const Clinic = mongoose.model('Clinic', clinicSchema);
