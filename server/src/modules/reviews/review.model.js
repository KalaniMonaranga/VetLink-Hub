import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import { REVIEW_STATUS, REVIEW_STATUS_VALUES } from '../../shared/constants/reviewStatuses.js';

const reviewSchema = new mongoose.Schema(
  {
    reviewId: {
      type: String,
      unique: true,
    },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: [true, 'Reviewer reference is required'] },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: [true, 'Provider reference is required'] },
    providerProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: [true, 'Provider profile reference is required'] },
    serviceListing: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceListing', required: [true, 'Service listing reference is required'] },
    serviceBooking: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceBooking', required: [true, 'Service booking reference is required'] },

    rating: {
      type: Number,
      required: [true, 'rating is required'],
      min: 1,
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: 'rating must be an integer between 1 and 5',
      },
    },
    title: { type: String, trim: true },
    comment: { type: String, trim: true },

    status: {
      type: String,
      enum: REVIEW_STATUS_VALUES,
      default: REVIEW_STATUS.PUBLISHED,
    },

    providerResponse: {
      message: { type: String, trim: true },
      respondedAt: { type: Date },
      respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    },

    moderationReason: { type: String, trim: true },
    moderatedAt: { type: Date },
    moderatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

reviewSchema.pre('save', async function assignReviewId() {
  if (this.reviewId) {
    return;
  }

  this.reviewId = await generateBusinessId('reviewId', 'REV');
});

reviewSchema.index({ provider: 1 });
reviewSchema.index({ serviceListing: 1 });
reviewSchema.index({ status: 1 });
// Only ONE active review per booking is enforced at the database level.
// A soft-deleted review (isActive: false) is excluded from this
// constraint via the partial filter, so an owner who deletes their review
// can submit a genuine replacement — without the partial filter, the
// unique index would permanently block any future review for that
// booking the moment the first one was soft-deleted.
reviewSchema.index({ serviceBooking: 1 }, { unique: true, partialFilterExpression: { isActive: true } });

export const Review = mongoose.model('Review', reviewSchema);
