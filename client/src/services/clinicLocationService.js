import { api } from './api';
import { normalizeApiError } from './apiError';

export const clinicLocationService = {
  searchNearbyClinics: async ({ latitude, longitude, radiusKm, emergencyAvailable, openNow, is24Hours }) => {
    try {
      const params = { latitude, longitude };
      if (radiusKm !== undefined) params.radiusKm = radiusKm;
      if (emergencyAvailable) params.emergencyAvailable = true;
      if (openNow) params.openNow = true;
      if (is24Hours) params.is24Hours = true;

      const response = await api.get('/clinics/nearby', { params });
      return response.data.data.clinics;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
