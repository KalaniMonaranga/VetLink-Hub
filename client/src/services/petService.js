import { api } from './api';
import { normalizeApiError } from './apiError';

export const petService = {
  getPets: async () => {
    try {
      const response = await api.get('/pets');
      return response.data.data.pets;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getPet: async (petId) => {
    try {
      const response = await api.get(`/pets/${petId}`);
      return response.data.data.pet;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  createPet: async (payload) => {
    try {
      const response = await api.post('/pets', payload);
      return response.data.data.pet;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  updatePet: async (petId, payload) => {
    try {
      const response = await api.patch(`/pets/${petId}`, payload);
      return response.data.data.pet;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  deletePet: async (petId) => {
    try {
      await api.delete(`/pets/${petId}`);
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getPetPassport: async (petId) => {
    try {
      const response = await api.get(`/pets/${petId}/passport`);
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
