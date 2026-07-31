import { api } from './api';
import { normalizeApiError } from './apiError';

export const ownerService = {
  getOwnerProfile: async () => {
    try {
      const response = await api.get('/owners/me');
      return response.data.data.owner;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  updateOwnerProfile: async (payload) => {
    try {
      const response = await api.patch('/owners/me', payload);
      return response.data.data.owner;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
