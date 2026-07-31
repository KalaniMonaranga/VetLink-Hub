import { api } from './api';
import { normalizeApiError } from './apiError';

export const adminDashboardService = {
  getSummary: async () => {
    try {
      const response = await api.get('/admin/analytics/summary');
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getRecentActivity: async (limit) => {
    try {
      const response = await api.get('/admin/analytics/recent-activity', { params: { limit } });
      return response.data.data.items;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getVerificationSummary: async () => {
    try {
      const response = await api.get('/admin/analytics/verifications');
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
