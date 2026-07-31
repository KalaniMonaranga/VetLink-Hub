import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import { CONFLICT_TYPE_VALUES, CONFLICT_ALERT_STATUS, CONFLICT_ALERT_STATUS_VALUES } from '../../shared/constants/conflictTypes.js';
import { CONFLICT_SEVERITY_VALUES } from '../../shared/constants/conflictSeverities.js';

const conflictAlertSchema = new mongoose.Schema(
  {
    conflictAlertId: {
      type: String,
      unique: true,
    },
    pet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pet',
      required: [true, 'Pet reference is required'],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner reference is required'],
    },
    veterinarian: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Veterinarian reference is required'],
    },
    prescription: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Prescription',
      required: [true, 'Prescription reference is required'],
    },
    proposedMedication: {
      type: String,
      trim: true,
    },
    existingMedication: {
      type: String,
      trim: true,
    },
    conflictRule: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ConflictRule',
    },
    ruleId: {
      type: String,
    },
    ruleVersion: {
      type: Number,
    },
    conflictType: {
      type: String,
      enum: CONFLICT_TYPE_VALUES,
      required: [true, 'conflictType is required'],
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
    evidenceSnapshot: {
      type: mongoose.Schema.Types.Mixed,
    },
    status: {
      type: String,
      enum: CONFLICT_ALERT_STATUS_VALUES,
      default: CONFLICT_ALERT_STATUS.OPEN,
    },
    acknowledgedAt: {
      type: Date,
    },
    acknowledgedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    acknowledgementNote: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

conflictAlertSchema.pre('save', async function assignConflictAlertId() {
  if (this.conflictAlertId) {
    return;
  }

  this.conflictAlertId = await generateBusinessId('conflictAlertId', 'CFA');
});

conflictAlertSchema.index({ pet: 1, createdAt: -1 });
conflictAlertSchema.index({ prescription: 1 });
conflictAlertSchema.index({ veterinarian: 1 });
conflictAlertSchema.index({ severity: 1 });
conflictAlertSchema.index({ status: 1 });
conflictAlertSchema.index({ conflictRule: 1 });

export const ConflictAlert = mongoose.model('ConflictAlert', conflictAlertSchema);
