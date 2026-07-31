import mongoose from 'mongoose';
import { Review } from './review.model.js';
import { ServiceBooking } from '../service-bookings/serviceBooking.model.js';
import { ServiceListing } from '../service-listings/serviceListing.model.js';
import { Provider } from '../providers/provider.model.js';
import { ApiError } from '../../core/ApiError.js';
import { createNotificationIfNotDuplicate } from '../notifications/notification.service.js';
import { publishToAdmin, publishToUser } from '../../realtime/realtimePublisher.js';
import { SOCKET_EVENTS } from '../../realtime/eventNames.js';
import { SERVICE_BOOKING_STATUS } from '../../shared/constants/serviceBookingStatuses.js';
import { REVIEW_STATUS } from '../../shared/constants/reviewStatuses.js';

const notifyReviewEvent = async ({ recipient, type, title, message, reviewId }) => {
  return createNotificationIfNotDuplicate({
    recipient,
    type,
    title,
    message,
    relatedEntityType: 'review',
    relatedEntityId: reviewId,
    scheduledFor: new Date(),
  });
};

export const createReview = async (reviewerId, serviceBookingId, data) => {
  const booking = await ServiceBooking.findOne({ serviceBookingId });

  if (!booking || String(booking.owner) !== String(reviewerId)) {
    throw ApiError.notFound('Service booking not found');
  }

  if (booking.status !== SERVICE_BOOKING_STATUS.COMPLETED) {
    throw ApiError.badRequest('A review requires a completed service booking');
  }

  const existing = await Review.findOne({ serviceBooking: booking._id, isActive: true });
  if (existing) {
    throw ApiError.conflict('A review already exists for this service booking');
  }

  const session = await mongoose.startSession();
  let review;

  try {
    await session.withTransaction(async () => {
      const [created] = await Review.create(
        [
          {
            reviewer: reviewerId,
            provider: booking.provider,
            providerProfile: booking.providerProfile,
            serviceListing: booking.serviceListing,
            serviceBooking: booking._id,
            rating: data.rating,
            title: data.title,
            comment: data.comment,
          },
        ],
        { session }
      );
      review = created;
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw ApiError.conflict('A review already exists for this service booking');
    }
    throw error;
  } finally {
    await session.endSession();
  }

  await notifyReviewEvent({
    recipient: booking.provider,
    type: 'review_created',
    title: 'New review received',
    message: `You received a new ${data.rating}-star review.`,
    reviewId: review.reviewId,
  });

  publishToAdmin(SOCKET_EVENTS.REVIEW_CREATED, {
    reviewId: review.reviewId,
    rating: review.rating,
    status: review.status,
    createdAt: review.createdAt,
  });

  return review;
};

export const listMyReviews = async (reviewerId) => {
  return Review.find({ reviewer: reviewerId, isActive: true }).sort({ createdAt: -1 });
};

const findMyReviewOrThrow = async (reviewerId, reviewId) => {
  const review = await Review.findOne({ reviewId, reviewer: reviewerId, isActive: true });
  if (!review) {
    throw ApiError.notFound('Review not found');
  }
  return review;
};

export const updateReview = async (reviewerId, reviewId, updates) => {
  const review = await findMyReviewOrThrow(reviewerId, reviewId);

  Object.assign(review, updates);
  await review.save();

  return review;
};

export const softDeleteReview = async (reviewerId, reviewId) => {
  const review = await findMyReviewOrThrow(reviewerId, reviewId);

  review.isActive = false;
  await review.save();

  return review;
};

export const listReviewsForProvider = async (providerUserId) => {
  return Review.find({ provider: providerUserId, isActive: true }).sort({ createdAt: -1 });
};

export const respondToReview = async (providerUserId, reviewId, message) => {
  const review = await Review.findOne({ reviewId, provider: providerUserId, isActive: true });

  if (!review) {
    throw ApiError.notFound('Review not found');
  }

  review.providerResponse = {
    message,
    respondedAt: new Date(),
    respondedBy: providerUserId,
  };
  await review.save();

  await notifyReviewEvent({
    recipient: review.reviewer,
    type: 'review_response_added',
    title: 'Provider responded to your review',
    message: 'The provider has responded to your review.',
    reviewId: review.reviewId,
  });

  return review;
};

const buildRatingSummary = (reviews) => {
  const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let total = 0;

  reviews.forEach((review) => {
    breakdown[review.rating] = (breakdown[review.rating] || 0) + 1;
    total += review.rating;
  });

  const totalReviews = reviews.length;
  const averageRating = totalReviews > 0 ? Math.round((total / totalReviews) * 100) / 100 : 0;

  return { totalReviews, averageRating, ratingBreakdown: breakdown };
};

export const listPublicReviewsForServiceListing = async (serviceListingBusinessId) => {
  const listing = await ServiceListing.findOne({ serviceListingId: serviceListingBusinessId });
  if (!listing) {
    throw ApiError.notFound('Service listing not found');
  }

  const reviews = await Review.find({
    serviceListing: listing._id,
    status: REVIEW_STATUS.PUBLISHED,
    isActive: true,
  }).sort({ createdAt: -1 });

  return { reviews, ...buildRatingSummary(reviews) };
};

export const listPublicReviewsForProvider = async (providerBusinessId) => {
  const provider = await Provider.findOne({ providerId: providerBusinessId });
  if (!provider) {
    throw ApiError.notFound('Provider not found');
  }

  const reviews = await Review.find({
    providerProfile: provider._id,
    status: REVIEW_STATUS.PUBLISHED,
    isActive: true,
  }).sort({ createdAt: -1 });

  return { reviews, ...buildRatingSummary(reviews) };
};

export const listReviewsForAdmin = async (query) => {
  const filter = {};

  if (query.status) filter.status = query.status;
  if (query.rating) filter.rating = query.rating;
  if (query.providerId) {
    const provider = await Provider.findOne({ providerId: query.providerId });
    filter.providerProfile = provider ? provider._id : null;
  }
  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { reviewId: { $regex: escaped, $options: 'i' } },
      { title: { $regex: escaped, $options: 'i' } },
      { comment: { $regex: escaped, $options: 'i' } },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [items, totalItems] = await Promise.all([
    Review.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    Review.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / query.limit) || 0,
    },
  };
};

export const getReviewForAdmin = async (reviewId) => {
  const review = await Review.findOne({ reviewId });
  if (!review) {
    throw ApiError.notFound('Review not found');
  }
  return review;
};

const publishReviewModerated = (review) => {
  const payload = {
    reviewId: review.reviewId,
    status: review.status,
    moderatedAt: review.moderatedAt,
  };

  publishToUser(review.provider, SOCKET_EVENTS.REVIEW_MODERATED, payload);
  publishToAdmin(SOCKET_EVENTS.REVIEW_MODERATED, payload);
};

export const hideReview = async (adminId, reviewId, moderationReason) => {
  const review = await Review.findOne({ reviewId });
  if (!review) {
    throw ApiError.notFound('Review not found');
  }

  review.status = REVIEW_STATUS.HIDDEN;
  review.moderationReason = moderationReason;
  review.moderatedAt = new Date();
  review.moderatedBy = adminId;
  await review.save();

  publishReviewModerated(review);

  return review;
};

export const unhideReview = async (adminId, reviewId) => {
  const review = await Review.findOne({ reviewId });
  if (!review) {
    throw ApiError.notFound('Review not found');
  }

  review.status = REVIEW_STATUS.PUBLISHED;
  review.moderatedAt = new Date();
  review.moderatedBy = adminId;
  await review.save();

  publishReviewModerated(review);

  return review;
};

export const flagReview = async (adminId, reviewId, moderationReason) => {
  const review = await Review.findOne({ reviewId });
  if (!review) {
    throw ApiError.notFound('Review not found');
  }

  review.status = REVIEW_STATUS.FLAGGED;
  review.moderationReason = moderationReason;
  review.moderatedAt = new Date();
  review.moderatedBy = adminId;
  await review.save();

  publishReviewModerated(review);

  return review;
};
