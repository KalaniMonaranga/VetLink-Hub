import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';

const ownerSchema = new mongoose.Schema(
  {
    ownerId: {
      type: String,
      unique: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      unique: true,
    },
    address: {
      addressLine1: { type: String, trim: true },
      addressLine2: { type: String, trim: true },
      city: { type: String, trim: true },
      district: { type: String, trim: true },
      postalCode: { type: String, trim: true },
      country: { type: String, trim: true, default: 'Sri Lanka' },
    },
    emergencyContact: {
      name: { type: String, trim: true },
      relationship: { type: String, trim: true },
      phone: { type: String, trim: true },
    },
    notificationPreferences: {
      vaccinationReminders: { type: Boolean, default: true },
      medicationReminders: { type: Boolean, default: true },
      appointmentReminders: { type: Boolean, default: true },
      emailNotifications: { type: Boolean, default: true },
    },
    profileImage: {
      url: { type: String },
      publicId: { type: String },
    },
  },
  { timestamps: true }
);

ownerSchema.pre('save', async function assignOwnerId() {
  if (this.ownerId) {
    return;
  }

  this.ownerId = await generateBusinessId('ownerId', 'OWN');
});

export const Owner = mongoose.model('Owner', ownerSchema);
