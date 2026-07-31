import { api } from './api';
import { normalizeApiError } from './apiError';

export const weightRecordService = {
  getWeightRecords: async (petId) => {
    try {
      const response = await api.get(`/pets/${petId}/weights`);
      return response.data.data.weightRecords;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  createWeightRecord: async (petId, payload) => {
    try {
      const response = await api.post(`/pets/${petId}/weights`, payload);
      return response.data.data.weightRecord;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
