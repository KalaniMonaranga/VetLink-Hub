import { api } from './api';
import { normalizeApiError } from './apiError';

export const veterinarianService = {
  getMyVeterinarianProfile: async () => {
    try {
      const response = await api.get('/veterinarians/me');
      return response.data.data.veterinarian;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  updateMyVeterinarianProfile: async (payload) => {
    try {
      const response = await api.patch('/veterinarians/me', payload);
      return response.data.data.veterinarian;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getMyClinics: async () => {
    try {
      const response = await api.get('/clinics/me');
      return response.data.data.clinics;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
