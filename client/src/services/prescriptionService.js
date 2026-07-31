import { api } from './api';
import { normalizeApiError } from './apiError';

export const prescriptionService = {
  getPetPrescriptions: async (petId) => {
    try {
      const response = await api.get(`/pets/${petId}/prescriptions`);
      return response.data.data.prescriptions;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getPrescription: async (prescriptionId) => {
    try {
      const response = await api.get(`/prescriptions/${prescriptionId}`);
      return response.data.data.prescription;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  createPrescription: async (petId, payload) => {
    try {
      const response = await api.post(`/pets/${petId}/prescriptions`, payload);
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  updatePrescription: async (prescriptionId, payload) => {
    try {
      const response = await api.patch(`/prescriptions/${prescriptionId}`, payload);
      return response.data.data.prescription;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  recheckConflicts: async (prescriptionId) => {
    try {
      const response = await api.post(`/prescriptions/${prescriptionId}/recheck-conflicts`);
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  signPrescription: async (prescriptionId, payload) => {
    try {
      const response = await api.post(`/prescriptions/${prescriptionId}/sign`, payload);
      return response.data.data.prescription;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  cancelPrescription: async (prescriptionId, cancellationReason) => {
    try {
      const response = await api.post(`/prescriptions/${prescriptionId}/cancel`, {
        cancellationReason,
      });
      return response.data.data.prescription;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
