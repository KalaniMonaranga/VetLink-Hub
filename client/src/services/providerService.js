import { api } from './api';
import { normalizeApiError } from './apiError';

export const providerService = {
  getMyProviderProfile: async () => {
    try {
      const response = await api.get('/providers/me');
      return response.data.data.provider;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  updateMyProviderProfile: async (payload) => {
    try {
      const response = await api.patch('/providers/me', payload);
      return response.data.data.provider;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
