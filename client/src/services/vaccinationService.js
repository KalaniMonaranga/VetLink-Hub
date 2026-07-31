import { api } from './api';
import { normalizeApiError } from './apiError';

export const vaccinationService = {
  getPetVaccinations: async (petId) => {
    try {
      const response = await api.get(`/pets/${petId}/vaccinations`);
      return response.data.data.vaccinations;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getUpcomingVaccinations: async (petId) => {
    try {
      const response = await api.get(`/pets/${petId}/vaccinations/upcoming`);
      return response.data.data.vaccinations;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  recordVaccination: async (petId, payload) => {
    try {
      const response = await api.post(`/pets/${petId}/vaccinations`, payload);
      return response.data.data.vaccination;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  updateVaccination: async (vaccinationId, payload) => {
    try {
      const response = await api.patch(`/vaccinations/${vaccinationId}`, payload);
      return response.data.data.vaccination;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  verifyVaccination: async (vaccinationId) => {
    try {
      const response = await api.patch(`/vaccinations/${vaccinationId}/verify`);
      return response.data.data.vaccination;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
