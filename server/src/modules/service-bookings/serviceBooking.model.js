import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import { SERVICE_BOOKING_STATUS, SERVICE_BOOKING_STATUS_VALUES } from '../../shared/constants/serviceBookingStatuses.js';
import { PRICING_UNIT_VALUES } from '../../shared/constants/marketplaceCategories.js';

const serviceBookingSchema = new mongoose.Schema(
  {
    serviceBookingId: {
      type: String,
      unique: true,
    },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: [true, 'Owner reference is required'] },
    pet: { type: mongoose.Schema.Types.ObjectId, ref: 'Pet', required: [true, 'Pet reference is required'] },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: [true, 'Provider reference is required'] },
    providerProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: [true, 'Provider profile reference is required'] },
    serviceListing: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceListing', required: [true, 'Service listing reference is required'] },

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
    providerSnapshot: {
      providerId: String,
      businessName: String,
      providerType: String,
      phone: String,
    },
    serviceSnapshot: {
      serviceListingId: String,
      title: String,
      category: String,
      price: mongoose.Schema.Types.Mixed,
      durationMinutes: Number,
    },

    requestedStart: { type: Date, required: [true, 'requestedStart is required'] },
    requestedEnd: { type: Date, required: [true, 'requestedEnd is required'] },

    ownerMessage: { type: String, trim: true },
    providerNotes: { type: String, trim: true },

    serviceAddress: {
      addressText: { type: String, trim: true },
      latitude: { type: Number },
      longitude: { type: Number },
    },

    status: {
      type: String,
      enum: SERVICE_BOOKING_STATUS_VALUES,
      default: SERVICE_BOOKING_STATUS.REQUESTED,
    },

    requestedAt: { type: Date, default: Date.now },
    acceptedAt: { type: Date },
    acceptedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rejectedAt: { type: Date },
    rejectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rejectionReason: { type: String, trim: true },
    startedAt: { type: Date },
    completedAt: { type: Date },
    completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    cancelledAt: { type: Date },
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    cancellationReason: { type: String, trim: true },

    priceSnapshot: {
      amount: Number,
      currency: { type: String, default: 'LKR' },
      pricingUnit: { type: String, enum: PRICING_UNIT_VALUES },
    },

    paymentStatus: {
      type: String,
      default: 'not_implemented',
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

serviceBookingSchema.pre('save', async function assignServiceBookingId() {
  if (this.serviceBookingId) {
    return;
  }

  this.serviceBookingId = await generateBusinessId('serviceBookingId', 'SBK');
});

serviceBookingSchema.index({ owner: 1, requestedStart: 1 });
serviceBookingSchema.index({ pet: 1, requestedStart: 1 });
// Supports the interval-overlap query in serviceBooking.service.js, which
// filters by provider + status and ranges over requestedStart/requestedEnd.
serviceBookingSchema.index({ provider: 1, status: 1, requestedStart: 1, requestedEnd: 1 });
serviceBookingSchema.index({ serviceListing: 1 });
serviceBookingSchema.index({ status: 1 });

export const ServiceBooking = mongoose.model('ServiceBooking', serviceBookingSchema);
