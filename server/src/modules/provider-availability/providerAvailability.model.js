import mongoose from 'mongoose';
import { DAY_OF_WEEK_VALUES } from '../../shared/constants/clinicStatuses.js';

const weeklyHoursSchema = new mongoose.Schema(
  {
    dayOfWeek: { type: String, enum: DAY_OF_WEEK_VALUES, required: true },
    isEnabled: { type: Boolean, default: false },
    startTime: { type: String, trim: true }, // "HH:mm", provider-local time
    endTime: { type: String, trim: true },
  },
  { _id: false }
);

const closurePeriodSchema = new mongoose.Schema(
  {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    reason: { type: String, trim: true },
  },
  { _id: false }
);

const providerAvailabilitySchema = new mongoose.Schema(
  {
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Provider',
      required: [true, 'Provider reference is required'],
    },
    timezone: {
      type: String,
      default: 'Asia/Colombo',
    },
    weeklyHours: {
      type: [weeklyHoursSchema],
      default: () => DAY_OF_WEEK_VALUES.map((dayOfWeek) => ({ dayOfWeek, isEnabled: false })),
    },
    closurePeriods: {
      type: [closurePeriodSchema],
      default: [],
    },
  },
  { timestamps: true }
);

providerAvailabilitySchema.index({ provider: 1 }, { unique: true });

export const ProviderAvailability = mongoose.model('ProviderAvailability', providerAvailabilitySchema);
