import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import {
  EMERGENCY_REQUEST_STATUS,
  EMERGENCY_REQUEST_STATUS_VALUES,
  OWNER_REPORTED_URGENCY_VALUES,
} from '../../shared/constants/emergencyRequestStatuses.js';
import { CLINIC_SERVICE_VALUES } from '../../shared/constants/clinicServices.js';

const scoreBreakdownSchema = new mongoose.Schema(
  {
    distanceScore: Number,
    emergencyScore: Number,
    openNowScore: Number,
    serviceScore: Number,
    speciesScore: Number,
    capacityScore: Number,
  },
  { _id: false }
);

const matchedClinicSchema = new mongoose.Schema(
  {
    clinic: { type: mongoose.Schema.Types.ObjectId, ref: 'Clinic' },
    clinicId: String,
    distanceKm: Number,
    totalScore: Number,
    scoreBreakdown: scoreBreakdownSchema,
    reasons: { type: [String], default: [] },
    matchedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const emergencyRequestSchema = new mongoose.Schema(
  {
    emergencyRequestId: {
      type: String,
      unique: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner reference is required'],
    },
    pet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pet',
      required: [true, 'Pet reference is required'],
    },

    petSnapshot: {
      petId: String,
      name: String,
      species: String,
      breed: String,
      sex: String,
      dateOfBirth: Date,
      ownerReportedAllergies: [String],
      ownerReportedConditions: [String],
    },

    requestLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        required: [true, 'requestLocation coordinates are required'],
      },
    },

    addressText: { type: String, trim: true },
    requestedService: {
      type: String,
      enum: CLINIC_SERVICE_VALUES,
      default: 'emergency_care',
    },

    ownerReportedUrgency: {
      type: String,
      enum: OWNER_REPORTED_URGENCY_VALUES,
      required: [true, 'ownerReportedUrgency is required'],
    },

    description: { type: String, trim: true },
    symptoms: { type: [String], default: [] },

    triageAssessment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TriageAssessment',
    },
    triageRiskLevel: {
      type: String,
    },
    triageAssessmentSnapshot: {
      type: mongoose.Schema.Types.Mixed,
    },

    status: {
      type: String,
      enum: EMERGENCY_REQUEST_STATUS_VALUES,
      default: EMERGENCY_REQUEST_STATUS.PENDING,
    },

    matchingRadiusKm: { type: Number, default: 25 },
    matchingVersion: { type: String },

    matchedClinics: { type: [matchedClinicSchema], default: [] },

    selectedClinic: { type: mongoose.Schema.Types.ObjectId, ref: 'Clinic' },
    selectedAt: { type: Date },
    acceptedAt: { type: Date },
    acceptedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    completedAt: { type: Date },
    cancelledAt: { type: Date },
    cancellationReason: { type: String, trim: true },
  },
  { timestamps: true }
);

emergencyRequestSchema.pre('save', async function assignEmergencyRequestId() {
  if (this.emergencyRequestId) {
    return;
  }

  this.emergencyRequestId = await generateBusinessId('emergencyRequestId', 'EMR');
});

emergencyRequestSchema.index({ requestLocation: '2dsphere' });
emergencyRequestSchema.index({ owner: 1 });
emergencyRequestSchema.index({ status: 1 });
emergencyRequestSchema.index({ selectedClinic: 1 });
emergencyRequestSchema.index({ triageAssessment: 1 }, { unique: true, sparse: true });

export const EmergencyRequest = mongoose.model('EmergencyRequest', emergencyRequestSchema);
