import { api } from './api';
import { normalizeApiError } from './apiError';

export const providerAvailabilityService = {
  getMyAvailability: async () => {
    try {
      const response = await api.get('/provider/availability/me');
      return response.data.data.availability;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  updateWeeklyHours: async (weeklyHours) => {
    try {
      const response = await api.patch('/provider/availability/me', { weeklyHours });
      return response.data.data.availability;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  addClosurePeriod: async (payload) => {
    try {
      const response = await api.post('/provider/availability/me/closures', payload);
      return response.data.data.availability;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  removeClosurePeriod: async (index) => {
    try {
      const response = await api.delete(`/provider/availability/me/closures/${index}`);
      return response.data.data.availability;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getPublicAvailability: async (providerId) => {
    try {
      const response = await api.get(`/marketplace/providers/${providerId}/availability`);
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
