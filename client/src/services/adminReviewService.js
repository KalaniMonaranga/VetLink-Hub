import { api } from './api';
import { normalizeApiError } from './apiError';

export const adminReviewService = {
  listReviews: async (params = {}) => {
    try {
      const response = await api.get('/admin/reviews', { params });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getReview: async (reviewId) => {
    try {
      const response = await api.get(`/admin/reviews/${reviewId}`);
      return response.data.data.review;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  hideReview: async (reviewId, moderationReason) => {
    try {
      const response = await api.patch(`/admin/reviews/${reviewId}/hide`, { moderationReason });
      return response.data.data.review;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  unhideReview: async (reviewId) => {
    try {
      const response = await api.patch(`/admin/reviews/${reviewId}/unhide`);
      return response.data.data.review;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  flagReview: async (reviewId, moderationReason) => {
    try {
      const response = await api.patch(`/admin/reviews/${reviewId}/flag`, { moderationReason });
      return response.data.data.review;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
