import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';

const SPECIES_VALUES = ['dog', 'cat', 'bird', 'rabbit', 'other'];

const vaccinationRuleSchema = new mongoose.Schema(
  {
    ruleId: {
      type: String,
      unique: true,
    },
    vaccineName: {
      type: String,
      required: [true, 'Vaccine name is required'],
      trim: true,
    },
    vaccineCode: {
      type: String,
      trim: true,
    },
    species: {
      type: String,
      enum: SPECIES_VALUES,
      required: [true, 'Species is required'],
    },
    breed: {
      type: String,
      trim: true,
    },
    minimumAgeWeeks: { type: Number, min: 0 },
    maximumAgeWeeks: { type: Number, min: 0 },
    initialDoseCount: { type: Number, min: 1, default: 1 },
    intervalDays: { type: Number, min: 0 },
    boosterIntervalDays: { type: Number, min: 0 },
    required: { type: Boolean, default: true },
    description: { type: String, trim: true },
    disclaimer: {
      type: String,
      trim: true,
      default:
        'This is a demonstration rule for prototype purposes only and does not replace professional veterinary advice.',
    },
    version: {
      type: Number,
      default: 1,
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

vaccinationRuleSchema.pre('save', async function assignRuleId() {
  if (this.ruleId) {
    return;
  }

  this.ruleId = await generateBusinessId('vaccinationRuleId', 'VCR');
});

vaccinationRuleSchema.index({ species: 1, vaccineCode: 1, version: 1 });
vaccinationRuleSchema.index({ isActive: 1 });
vaccinationRuleSchema.index({ effectiveFrom: 1 });
vaccinationRuleSchema.index({ effectiveTo: 1 });

export const VaccinationRule = mongoose.model('VaccinationRule', vaccinationRuleSchema);
