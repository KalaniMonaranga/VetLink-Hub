import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import { DAY_OF_WEEK_VALUES } from '../../shared/constants/clinicStatuses.js';
import { APPOINTMENT_SERVICE_VALUES } from '../../shared/constants/appointmentServices.js';

const availabilityRuleSchema = new mongoose.Schema(
  {
    availabilityRuleId: {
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
    service: {
      type: String,
      enum: APPOINTMENT_SERVICE_VALUES,
      required: [true, 'service is required'],
    },
    dayOfWeek: {
      type: String,
      enum: DAY_OF_WEEK_VALUES,
      required: [true, 'dayOfWeek is required'],
    },
    startTime: {
      type: String,
      required: [true, 'startTime is required'],
      trim: true,
    },
    endTime: {
      type: String,
      required: [true, 'endTime is required'],
      trim: true,
    },
    slotDurationMinutes: {
      type: Number,
      required: [true, 'slotDurationMinutes is required'],
      min: 10,
      max: 240,
    },
    bufferMinutes: {
      type: Number,
      default: 0,
      min: 0,
      max: 120,
    },
    timezone: {
      type: String,
      default: 'Asia/Colombo',
    },
    effectiveFrom: {
      type: Date,
      default: Date.now,
    },
    effectiveTo: {
      type: Date,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

availabilityRuleSchema.pre('save', async function assignAvailabilityRuleId() {
  if (this.availabilityRuleId) {
    return;
  }

  this.availabilityRuleId = await generateBusinessId('availabilityRuleId', 'AVL');
});

availabilityRuleSchema.index({ clinic: 1, veterinarian: 1, service: 1, dayOfWeek: 1 });
availabilityRuleSchema.index({ isActive: 1 });

export const AvailabilityRule = mongoose.model('AvailabilityRule', availabilityRuleSchema);
