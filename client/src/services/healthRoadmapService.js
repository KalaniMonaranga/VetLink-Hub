import { api } from './api';
import { normalizeApiError } from './apiError';

export const healthRoadmapService = {
  getPetHealthRoadmap: async (petId) => {
    try {
      const response = await api.get(`/pets/${petId}/health-roadmap`);
      return response.data.data.roadmap;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
