import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';

const RECORDED_BY_ROLE_VALUES = ['owner', 'veterinarian'];

const weightRecordSchema = new mongoose.Schema(
  {
    weightRecordId: {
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
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Recorder reference is required'],
    },
    recordedByRole: {
      type: String,
      enum: RECORDED_BY_ROLE_VALUES,
      required: [true, 'recordedByRole is required'],
    },
    weightKg: {
      type: Number,
      required: [true, 'weightKg is required'],
      min: [0.01, 'weightKg must be greater than zero'],
    },
    recordedAt: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    veterinarianProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Veterinarian',
    },
  },
  { timestamps: true }
);

weightRecordSchema.pre('save', async function assignWeightRecordId() {
  if (this.weightRecordId) {
    return;
  }

  this.weightRecordId = await generateBusinessId('weightRecordId', 'WGT');
});

weightRecordSchema.index({ pet: 1, recordedAt: -1 });
weightRecordSchema.index({ owner: 1 });

export const WeightRecord = mongoose.model('WeightRecord', weightRecordSchema);
