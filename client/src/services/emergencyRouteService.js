import { api } from './api';
import { normalizeApiError } from './apiError';

export const emergencyRouteService = {
  estimateRoute: async ({ origin, destination }) => {
    try {
      const response = await api.post('/emergency-routing/estimate', { origin, destination });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
