import { api } from './api';
import { normalizeApiError } from './apiError';

export const adminEmergencyService = {
  listEmergencies: async (params = {}) => {
    try {
      const response = await api.get('/admin/emergency-requests', { params });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getEmergency: async (emergencyRequestId) => {
    try {
      const response = await api.get(`/admin/emergency-requests/${emergencyRequestId}`);
      return response.data.data.emergencyRequest;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
