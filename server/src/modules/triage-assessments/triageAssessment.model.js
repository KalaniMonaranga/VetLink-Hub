import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import { TRIAGE_RISK_LEVEL_VALUES } from '../../shared/constants/triageRiskLevels.js';
import {
  TRIAGE_ASSESSMENT_STATUS_VALUES,
  TRIAGE_ASSESSMENT_SOURCE_VALUES,
} from '../../shared/constants/triageStatuses.js';

const matchedRuleSnapshotSchema = new mongoose.Schema(
  {
    ruleId: String,
    version: Number,
    title: String,
    matchedReason: String,
    riskLevel: { type: String, enum: TRIAGE_RISK_LEVEL_VALUES },
    score: Number,
    isRedFlag: Boolean,
  },
  { _id: false }
);

const petSnapshotSchema = new mongoose.Schema(
  {
    petId: String,
    species: String,
    breed: String,
    ageMonths: Number,
    weightKg: Number,
    pregnancyStatus: String,
    chronicConditionCodes: { type: [String], default: [] },
  },
  { _id: false }
);

const triageAssessmentSchema = new mongoose.Schema(
  {
    triageAssessmentId: {
      type: String,
      unique: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    pet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pet',
    },
    emergencyRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmergencyRequest',
    },
    source: {
      type: String,
      enum: TRIAGE_ASSESSMENT_SOURCE_VALUES,
      required: [true, 'source is required'],
    },
    inputSnapshot: {
      // Normalized structured questionnaire answers only (no free-text
      // beyond the length-capped additionalDescription field). Never the
      // full medical ledger.
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    petSnapshot: {
      type: petSnapshotSchema,
      default: undefined,
    },
    assessmentStatus: {
      type: String,
      enum: TRIAGE_ASSESSMENT_STATUS_VALUES,
      required: [true, 'assessmentStatus is required'],
    },
    riskLevel: {
      type: String,
      enum: TRIAGE_RISK_LEVEL_VALUES,
      required: [true, 'riskLevel is required'],
    },
    totalScore: {
      type: Number,
      default: 0,
    },
    matchedRules: {
      type: [matchedRuleSnapshotSchema],
      default: [],
    },
    redFlags: {
      type: [matchedRuleSnapshotSchema],
      default: [],
    },
    reasons: {
      type: [String],
      default: [],
    },
    safeFirstAidGuidance: {
      type: [String],
      default: [],
    },
    recommendedAction: {
      type: String,
      trim: true,
    },
    clinicSearchRecommended: {
      type: Boolean,
      default: false,
    },
    emergencyRequestSuggested: {
      type: Boolean,
      default: false,
    },
    rulesetVersion: {
      type: String,
    },
    disclaimer: {
      type: String,
      trim: true,
    },
    assessedAt: {
      type: Date,
      default: Date.now,
    },
    supersededBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TriageAssessment',
    },
  },
  { timestamps: true }
);

triageAssessmentSchema.pre('save', async function assignTriageAssessmentId() {
  if (this.triageAssessmentId) {
    return;
  }

  this.triageAssessmentId = await generateBusinessId('triageAssessmentId', 'TRI');
});

triageAssessmentSchema.index({ owner: 1, assessedAt: -1 });
triageAssessmentSchema.index({ pet: 1, assessedAt: -1 });
triageAssessmentSchema.index({ riskLevel: 1 });
triageAssessmentSchema.index({ emergencyRequest: 1 });
triageAssessmentSchema.index({ assessedAt: -1 });

export const TriageAssessment = mongoose.model('TriageAssessment', triageAssessmentSchema);
