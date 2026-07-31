import { api } from './api';
import { normalizeApiError } from './apiError';

export const reviewService = {
  createReview: async (serviceBookingId, payload) => {
    try {
      const response = await api.post(`/service-bookings/${serviceBookingId}/review`, payload);
      return response.data.data.review;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  listMyReviews: async () => {
    try {
      const response = await api.get('/reviews/me');
      return response.data.data.reviews;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  updateReview: async (reviewId, payload) => {
    try {
      const response = await api.patch(`/reviews/${reviewId}`, payload);
      return response.data.data.review;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  deleteReview: async (reviewId) => {
    try {
      await api.delete(`/reviews/${reviewId}`);
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  listReviewsForProvider: async () => {
    try {
      const response = await api.get('/provider/reviews');
      return response.data.data.reviews;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  respondToReview: async (reviewId, message) => {
    try {
      const response = await api.patch(`/provider/reviews/${reviewId}/respond`, { message });
      return response.data.data.review;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  listPublicReviewsForServiceListing: async (serviceListingId) => {
    try {
      const response = await api.get(`/marketplace/services/${serviceListingId}/reviews`);
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  listPublicReviewsForProvider: async (providerId) => {
    try {
      const response = await api.get(`/marketplace/providers/${providerId}/reviews`);
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
