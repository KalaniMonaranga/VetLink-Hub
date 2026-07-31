import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';

const SPECIES_VALUES = ['dog', 'cat', 'bird', 'rabbit', 'other'];
const SEVERITY_VALUES = ['information', 'attention', 'important'];

const breedHealthRuleSchema = new mongoose.Schema(
  {
    ruleId: {
      type: String,
      unique: true,
    },
    species: {
      type: String,
      enum: SPECIES_VALUES,
      required: [true, 'Species is required'],
    },
    breed: {
      type: String,
      trim: true,
      required: [true, 'Breed is required'],
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    recommendedCheck: {
      type: String,
      trim: true,
    },
    recommendedIntervalDays: {
      type: Number,
      min: 0,
    },
    minimumAgeMonths: {
      type: Number,
      min: 0,
    },
    maximumAgeMonths: {
      type: Number,
      min: 0,
    },
    severity: {
      type: String,
      enum: SEVERITY_VALUES,
      default: 'information',
    },
    disclaimer: {
      type: String,
      trim: true,
      default:
        'This is general breed-awareness information for prototype purposes only. Please consult a veterinarian for medical advice.',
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

breedHealthRuleSchema.pre('save', async function assignRuleId() {
  if (this.ruleId) {
    return;
  }

  this.ruleId = await generateBusinessId('breedHealthRuleId', 'BHR');
});

breedHealthRuleSchema.index({ species: 1, breed: 1, version: 1 });
breedHealthRuleSchema.index({ isActive: 1 });

export const BreedHealthRule = mongoose.model('BreedHealthRule', breedHealthRuleSchema);
