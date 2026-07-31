import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import { CONFLICT_TYPE_VALUES } from '../../shared/constants/conflictTypes.js';
import { CONFLICT_SEVERITY_VALUES } from '../../shared/constants/conflictSeverities.js';

const conflictRuleSchema = new mongoose.Schema(
  {
    ruleId: {
      type: String,
      unique: true,
    },
    conflictType: {
      type: String,
      enum: CONFLICT_TYPE_VALUES,
      required: [true, 'conflictType is required'],
    },
    medicationCodes: {
      type: [String],
      default: [],
    },
    allergyTerms: {
      type: [String],
      default: [],
    },
    conditionTerms: {
      type: [String],
      default: [],
    },
    applicableSpecies: {
      type: [String],
      default: [],
    },
    severity: {
      type: String,
      enum: CONFLICT_SEVERITY_VALUES,
      required: [true, 'severity is required'],
    },
    title: {
      type: String,
      required: [true, 'title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    veterinarianGuidance: {
      type: String,
      trim: true,
    },
    requiresAcknowledgement: {
      type: Boolean,
      default: false,
    },
    version: {
      type: Number,
      default: 1,
    },
    disclaimer: {
      type: String,
      trim: true,
      default:
        'This is a fictional demonstration conflict rule for prototype purposes only. It is a warning for veterinarian review, not a diagnosis, and does not replace professional clinical judgement.',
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

conflictRuleSchema.pre('save', async function assignRuleId() {
  if (this.ruleId) {
    return;
  }

  this.ruleId = await generateBusinessId('conflictRuleId', 'CFR');
});

conflictRuleSchema.index({ conflictType: 1 });
conflictRuleSchema.index({ medicationCodes: 1 });
conflictRuleSchema.index({ severity: 1 });
conflictRuleSchema.index({ version: 1 });
conflictRuleSchema.index({ isActive: 1 });

export const ConflictRule = mongoose.model('ConflictRule', conflictRuleSchema);
