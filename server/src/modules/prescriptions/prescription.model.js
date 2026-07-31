import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import { PRESCRIPTION_STATUS, PRESCRIPTION_STATUS_VALUES } from '../../shared/constants/prescriptionStatuses.js';

const prescriptionItemSchema = new mongoose.Schema(
  {
    medicationName: { type: String, trim: true, required: true },
    genericName: { type: String, trim: true },
    drugCode: { type: String, trim: true },
    doseText: { type: String, trim: true },
    unit: { type: String, trim: true },
    route: { type: String, trim: true },
    frequency: { type: String, trim: true },
    duration: { type: String, trim: true },
    quantity: { type: String, trim: true },
    instructions: { type: String, trim: true },
    notes: { type: String, trim: true },
  },
  { _id: false }
);

const prescriptionSchema = new mongoose.Schema(
  {
    prescriptionId: {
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
    veterinarianProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Veterinarian',
      required: [true, 'Veterinarian profile reference is required'],
    },
    relatedMedicalRecord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MedicalRecord',
    },

    petSnapshot: {
      petId: String,
      name: String,
      species: String,
      breed: String,
      ownerReportedAllergies: [String],
      ownerReportedConditions: [String],
    },

    veterinarianSnapshot: {
      veterinarianId: String,
      firstName: String,
      lastName: String,
      doctorRegistrationNumber: String,
      clinicName: String,
    },

    prescribedDate: {
      type: Date,
      default: Date.now,
    },
    startDate: { type: Date },
    endDate: { type: Date },

    items: {
      type: [prescriptionItemSchema],
      default: [],
    },

    clinicalReason: { type: String, trim: true },
    veterinarianNotes: { type: String, trim: true },

    status: {
      type: String,
      enum: PRESCRIPTION_STATUS_VALUES,
      default: PRESCRIPTION_STATUS.DRAFT,
    },

    conflictCheck: {
      checkedAt: { type: Date },
      ruleVersionsUsed: [
        {
          ruleId: String,
          version: Number,
          _id: false,
        },
      ],
      totalAlerts: { type: Number, default: 0 },
      highestSeverity: { type: String, default: 'none' },
      hasCriticalConflict: { type: Boolean, default: false },
    },

    acknowledgedConflictAlerts: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ConflictAlert',
      },
    ],
    overrideReason: { type: String, trim: true },

    signedAt: { type: Date },
    signedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    contentHash: { type: String },

    cancelledAt: { type: Date },
    cancellationReason: { type: String, trim: true },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

prescriptionSchema.pre('save', async function assignPrescriptionId() {
  if (this.prescriptionId) {
    return;
  }

  this.prescriptionId = await generateBusinessId('prescriptionId', 'RX');
});

prescriptionSchema.index({ pet: 1, prescribedDate: -1 });
prescriptionSchema.index({ owner: 1 });
prescriptionSchema.index({ veterinarian: 1 });
prescriptionSchema.index({ status: 1 });
prescriptionSchema.index({ startDate: 1 });
prescriptionSchema.index({ endDate: 1 });

export const Prescription = mongoose.model('Prescription', prescriptionSchema);
