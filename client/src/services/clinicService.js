import { api } from './api';
import { normalizeApiError } from './apiError';

export const clinicService = {
  getPublicClinic: async (clinicId) => {
    try {
      const response = await api.get(`/clinics/${clinicId}`);
      return response.data.data.clinic;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  createClinic: async (payload) => {
    try {
      const response = await api.post('/clinics', payload);
      return response.data.data.clinic;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getClinicForManagement: async (clinicId) => {
    try {
      const response = await api.get(`/clinics/${clinicId}/manage`);
      return response.data.data.clinic;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  updateClinic: async (clinicId, payload) => {
    try {
      const response = await api.patch(`/clinics/${clinicId}`, payload);
      return response.data.data.clinic;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
