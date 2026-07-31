import { api } from './api';
import { normalizeApiError } from './apiError';

export const medicalRecordService = {
  getPetMedicalRecords: async (petId) => {
    try {
      const response = await api.get(`/medical-records/pets/${petId}`);
      return response.data.data.records;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getMedicalRecord: async (recordId) => {
    try {
      const response = await api.get(`/medical-records/${recordId}`);
      return response.data.data.record;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  createMedicalRecord: async (petId, payload) => {
    try {
      const response = await api.post(`/medical-records/pets/${petId}`, payload);
      return response.data.data.record;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  updateMedicalRecord: async (recordId, payload) => {
    try {
      const response = await api.patch(`/medical-records/${recordId}`, payload);
      return response.data.data.record;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  signMedicalRecord: async (recordId) => {
    try {
      const response = await api.post(`/medical-records/${recordId}/sign`);
      return response.data.data.record;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
