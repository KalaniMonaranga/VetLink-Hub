import { api } from './api';
import { normalizeApiError } from './apiError';

export const adminAnalyticsService = {
  getSummary: async () => {
    try {
      const response = await api.get('/admin/analytics/summary');
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getUserGrowth: async (params = {}) => {
    try {
      const response = await api.get('/admin/analytics/user-growth', { params });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getAppointmentAnalytics: async (params = {}) => {
    try {
      const response = await api.get('/admin/analytics/appointments', { params });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getEmergencyAnalytics: async (params = {}) => {
    try {
      const response = await api.get('/admin/analytics/emergencies', { params });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getMedicalAnalytics: async (params = {}) => {
    try {
      const response = await api.get('/admin/analytics/medical', { params });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getMarketplaceAnalytics: async () => {
    try {
      const response = await api.get('/admin/analytics/marketplace');
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getVerificationAnalytics: async () => {
    try {
      const response = await api.get('/admin/analytics/verifications');
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getRecentActivity: async (limit) => {
    try {
      const response = await api.get('/admin/analytics/recent-activity', { params: { limit } });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getTrends: async (params = {}) => {
    try {
      const response = await api.get('/admin/analytics/trends', { params });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
