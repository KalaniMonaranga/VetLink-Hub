import { api } from './api';
import { normalizeApiError } from './apiError';

export const providerLocationService = {
  searchNearbyProviders: async ({ latitude, longitude, radiusKm, category, mobileService, availableOnly }) => {
    try {
      const params = { latitude, longitude };
      if (radiusKm !== undefined) params.radiusKm = radiusKm;
      if (category) params.category = category;
      if (mobileService) params.mobileService = true;
      if (availableOnly) params.availableOnly = true;

      const response = await api.get('/providers/nearby', { params });
      return response.data.data.providers;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getPublicProvider: async (providerId) => {
    try {
      const response = await api.get(`/providers/${providerId}`);
      return response.data.data.provider;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
