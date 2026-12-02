import { api } from './api';
import { normalizeApiError } from './apiError';

export const locationService = {
  searchAddress: async (query) => {
    try {
      const response = await api.get('/location/search', { params: { query } });
      return response.data.data.results;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  reverseGeocode: async (latitude, longitude) => {
    try {
      const response = await api.get('/location/reverse', { params: { latitude, longitude } });
      return response.data.data.result;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
