import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import { TRIAGE_RISK_LEVEL, TRIAGE_RISK_LEVEL_VALUES } from '../../shared/constants/triageRiskLevels.js';

const SPECIES_VALUES = ['dog', 'cat', 'bird', 'rabbit', 'other'];

const triageRuleSchema = new mongoose.Schema(
  {
    ruleId: {
      type: String,
      unique: true,
    },
    // Stable identifier shared by every version in a rule's history. Set to
    // this document's own ruleId when a rule is first created (version 1),
    // and copied forward unchanged on every subsequent version so that
    // "GET .../:ruleId/versions" can find the full lineage regardless of
    // which version's ruleId was used to look it up.
    ruleFamilyId: {
      type: String,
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
    symptomCodes: {
      type: [String],
      default: [],
    },
    species: {
      type: [String],
      enum: SPECIES_VALUES,
      default: [],
    },
    minimumAgeMonths: {
      type: Number,
      min: 0,
    },
    maximumAgeMonths: {
      type: Number,
      min: 0,
    },
    pregnancyApplicable: {
      type: Boolean,
      default: false,
    },
    chronicConditionCodes: {
      type: [String],
      default: [],
    },
    requiredAnswers: {
      // Plain data map of questionKey -> allowed value(s) that must be
      // present in the questionnaire input for this rule to be eligible.
      // Evaluated with ordinary equality/array-includes checks in the
      // engine — never eval/Function/dynamic code.
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    excludedAnswers: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    riskLevel: {
      type: String,
      enum: TRIAGE_RISK_LEVEL_VALUES,
      required: [true, 'riskLevel is required'],
    },
    score: {
      type: Number,
      required: [true, 'score is required'],
      min: 0,
    },
    isRedFlag: {
      type: Boolean,
      default: false,
    },
    urgencyMessage: {
      type: String,
      trim: true,
    },
    safeFirstAidGuidance: {
      type: String,
      trim: true,
    },
    recommendedAction: {
      type: String,
      trim: true,
    },
    version: {
      type: Number,
      default: 1,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    effectiveFrom: {
      type: Date,
      default: Date.now,
    },
    effectiveTo: {
      type: Date,
    },
    disclaimer: {
      type: String,
      trim: true,
      default:
        'This is a demonstration decision-support rule for prototype purposes only. It must be reviewed by a qualified veterinary professional before any real-world use and does not replace veterinary diagnosis or treatment.',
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

triageRuleSchema.pre('save', async function assignRuleId() {
  if (this.ruleId) {
    return;
  }

  this.ruleId = await generateBusinessId('triageRuleId', 'TRR');
});

// Critical rules are always treated as red flags regardless of what an
// admin submits — this cannot be bypassed by rule input.
triageRuleSchema.pre('save', function forceCriticalRedFlag() {
  if (this.riskLevel === TRIAGE_RISK_LEVEL.CRITICAL) {
    this.isRedFlag = true;
  }
});

triageRuleSchema.index({ isActive: 1 });
triageRuleSchema.index({ riskLevel: 1 });
triageRuleSchema.index({ species: 1 });
triageRuleSchema.index({ effectiveFrom: 1 });
triageRuleSchema.index({ effectiveTo: 1 });
triageRuleSchema.index({ ruleId: 1, version: 1 });
triageRuleSchema.index({ ruleFamilyId: 1, version: 1 });

export const TriageRule = mongoose.model('TriageRule', triageRuleSchema);
