import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import {
  CLINIC_STAFF_ROLE_VALUES,
  CLINIC_STAFF_STATUS,
  CLINIC_STAFF_STATUS_VALUES,
} from '../../shared/constants/clinicStatuses.js';

const clinicStaffSchema = new mongoose.Schema(
  {
    clinicStaffId: {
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
      required: [true, 'Veterinarian user reference is required'],
    },
    veterinarianProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Veterinarian',
      required: [true, 'Veterinarian profile reference is required'],
    },
    staffRole: {
      type: String,
      enum: CLINIC_STAFF_ROLE_VALUES,
      required: [true, 'staffRole is required'],
    },
    status: {
      type: String,
      enum: CLINIC_STAFF_STATUS_VALUES,
      default: CLINIC_STAFF_STATUS.INVITED,
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    joinedAt: { type: Date },
    removedAt: { type: Date },
  },
  { timestamps: true }
);

clinicStaffSchema.pre('save', async function assignClinicStaffId() {
  if (this.clinicStaffId) {
    return;
  }

  this.clinicStaffId = await generateBusinessId('clinicStaffId', 'CST');
});

clinicStaffSchema.index({ clinic: 1, veterinarian: 1, status: 1 });
clinicStaffSchema.index({ clinic: 1 });

export const ClinicStaff = mongoose.model('ClinicStaff', clinicStaffSchema);
