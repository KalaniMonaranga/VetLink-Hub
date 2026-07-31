import { api } from './api';
import { normalizeApiError } from './apiError';

export const emergencyRequestService = {
  createEmergencyRequest: async (petId, payload) => {
    try {
      const response = await api.post(`/pets/${petId}/emergency-requests`, payload);
      return response.data.data.emergencyRequest;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getOwnerEmergencyRequests: async () => {
    try {
      const response = await api.get('/emergency-requests');
      return response.data.data.emergencyRequests;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getEmergencyRequest: async (emergencyRequestId) => {
    try {
      const response = await api.get(`/emergency-requests/${emergencyRequestId}`);
      return response.data.data.emergencyRequest;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  matchEmergencyClinics: async (emergencyRequestId) => {
    try {
      const response = await api.post(`/emergency-requests/${emergencyRequestId}/match`);
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  selectEmergencyClinic: async (emergencyRequestId, clinicId) => {
    try {
      const response = await api.patch(`/emergency-requests/${emergencyRequestId}/select-clinic`, {
        clinicId,
      });
      return response.data.data.emergencyRequest;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  cancelEmergencyRequest: async (emergencyRequestId, cancellationReason) => {
    try {
      const response = await api.patch(`/emergency-requests/${emergencyRequestId}/cancel`, {
        cancellationReason,
      });
      return response.data.data.emergencyRequest;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
