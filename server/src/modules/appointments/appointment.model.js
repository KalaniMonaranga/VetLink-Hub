import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import { APPOINTMENT_STATUS, APPOINTMENT_STATUS_VALUES } from '../../shared/constants/appointmentStatuses.js';
import { APPOINTMENT_SERVICE_VALUES } from '../../shared/constants/appointmentServices.js';

const rescheduleEntrySchema = new mongoose.Schema(
  {
    previousStart: Date,
    previousEnd: Date,
    newStart: Date,
    newEnd: Date,
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    changedByRole: { type: String },
    reason: { type: String, trim: true },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const appointmentSchema = new mongoose.Schema(
  {
    appointmentId: {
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
    clinic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Clinic',
      required: [true, 'Clinic reference is required'],
    },
    veterinarian: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    veterinarianProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Veterinarian',
    },

    service: {
      type: String,
      enum: APPOINTMENT_SERVICE_VALUES,
      required: [true, 'service is required'],
    },
    scheduledStart: {
      type: Date,
      required: [true, 'scheduledStart is required'],
    },
    scheduledEnd: {
      type: Date,
      required: [true, 'scheduledEnd is required'],
    },
    timezone: {
      type: String,
      default: 'Asia/Colombo',
    },

    bookingKey: {
      type: String,
    },
    isSlotBlocking: {
      type: Boolean,
      default: true,
    },

    ownerMessage: { type: String, trim: true },
    clinicNotes: { type: String, trim: true },

    status: {
      type: String,
      enum: APPOINTMENT_STATUS_VALUES,
      default: APPOINTMENT_STATUS.REQUESTED,
    },

    ownerSnapshot: {
      firstName: String,
      lastName: String,
      phone: String,
    },
    petSnapshot: {
      petId: String,
      name: String,
      species: String,
      breed: String,
      sex: String,
    },
    clinicSnapshot: {
      clinicId: String,
      name: String,
      phone: String,
      address: mongoose.Schema.Types.Mixed,
    },
    veterinarianSnapshot: {
      veterinarianId: String,
      firstName: String,
      lastName: String,
      doctorRegistrationNumber: String,
    },

    requestedAt: { type: Date, default: Date.now },
    confirmedAt: { type: Date },
    confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rejectedAt: { type: Date },
    rejectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rejectionReason: { type: String, trim: true },

    rescheduleHistory: { type: [rescheduleEntrySchema], default: [] },

    cancelledAt: { type: Date },
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    cancellationReason: { type: String, trim: true },
    completedAt: { type: Date },
    completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    noShowAt: { type: Date },
    markedNoShowBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    reminderNotificationIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Notification',
      },
    ],

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

appointmentSchema.pre('save', async function assignAppointmentId() {
  if (this.appointmentId) {
    return;
  }

  this.appointmentId = await generateBusinessId('appointmentId', 'APT');
});

appointmentSchema.index({ owner: 1, scheduledStart: 1 });
appointmentSchema.index({ pet: 1, scheduledStart: 1 });
appointmentSchema.index({ clinic: 1, scheduledStart: 1 });
appointmentSchema.index({ veterinarian: 1, scheduledStart: 1 });
appointmentSchema.index({ status: 1 });
appointmentSchema.index({ scheduledStart: 1 });
appointmentSchema.index(
  { bookingKey: 1 },
  { unique: true, partialFilterExpression: { isSlotBlocking: true } }
);

export const Appointment = mongoose.model('Appointment', appointmentSchema);
