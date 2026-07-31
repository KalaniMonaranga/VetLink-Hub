import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';

const NOTIFICATION_TYPE_VALUES = [
  'vaccination_due',
  'vaccination_overdue',
  'roadmap_update',
  'general',
  'appointment_requested',
  'appointment_confirmed',
  'appointment_rejected',
  'appointment_rescheduled',
  'appointment_cancelled',
  'appointment_reminder',
  'appointment_completed',
  'appointment_no_show',
  'appointment_updated',
  'service_booking_requested',
  'service_booking_accepted',
  'service_booking_rejected',
  'service_booking_started',
  'service_booking_completed',
  'service_booking_cancelled',
  'adoption_application_submitted',
  'adoption_application_under_review',
  'adoption_application_approved',
  'adoption_application_rejected',
  'adoption_application_withdrawn',
  'review_created',
  'review_response_added',
  'emergency_created',
  'emergency_clinic_matched',
  'emergency_clinic_selected',
  'emergency_status_updated',
  'emergency_cancelled',
  'verification_updated',
];

const notificationSchema = new mongoose.Schema(
  {
    notificationId: {
      type: String,
      unique: true,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Recipient reference is required'],
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPE_VALUES,
      required: [true, 'Notification type is required'],
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
    },
    relatedPet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pet',
    },
    relatedEntityType: {
      type: String,
      trim: true,
    },
    relatedEntityId: {
      type: String,
      trim: true,
    },
    scheduledFor: {
      type: Date,
      default: Date.now,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

notificationSchema.pre('save', async function assignNotificationId() {
  if (this.notificationId) {
    return;
  }

  this.notificationId = await generateBusinessId('notificationId', 'NOT');
});

notificationSchema.index({ recipient: 1, isRead: 1 });
notificationSchema.index({ recipient: 1, scheduledFor: 1 });
notificationSchema.index({ relatedPet: 1 });
notificationSchema.index({ type: 1 });

export const Notification = mongoose.model('Notification', notificationSchema);
