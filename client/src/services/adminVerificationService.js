import { api } from './api';
import { normalizeApiError } from './apiError';

export const adminVerificationService = {
  listPendingVeterinarians: async () => {
    try {
      const response = await api.get('/admin/verifications/veterinarians/pending');
      return response.data.data.veterinarians;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getVeterinarian: async (veterinarianId) => {
    try {
      const response = await api.get(`/admin/verifications/veterinarians/${veterinarianId}`);
      return response.data.data.veterinarian;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  approveVeterinarian: async (veterinarianId) => {
    try {
      const response = await api.patch(`/admin/verifications/veterinarians/${veterinarianId}/approve`);
      return response.data.data.veterinarian;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  rejectVeterinarian: async (veterinarianId, rejectionReason) => {
    try {
      const response = await api.patch(`/admin/verifications/veterinarians/${veterinarianId}/reject`, {
        rejectionReason,
      });
      return response.data.data.veterinarian;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  suspendVeterinarian: async (veterinarianId) => {
    try {
      const response = await api.patch(`/admin/verifications/veterinarians/${veterinarianId}/suspend`);
      return response.data.data.veterinarian;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  listPendingProviders: async () => {
    try {
      const response = await api.get('/admin/verifications/providers/pending');
      return response.data.data.providers;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getProvider: async (providerId) => {
    try {
      const response = await api.get(`/admin/verifications/providers/${providerId}`);
      return response.data.data.provider;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  approveProvider: async (providerId) => {
    try {
      const response = await api.patch(`/admin/verifications/providers/${providerId}/approve`);
      return response.data.data.provider;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  rejectProvider: async (providerId, rejectionReason) => {
    try {
      const response = await api.patch(`/admin/verifications/providers/${providerId}/reject`, {
        rejectionReason,
      });
      return response.data.data.provider;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  suspendProvider: async (providerId) => {
    try {
      const response = await api.patch(`/admin/verifications/providers/${providerId}/suspend`);
      return response.data.data.provider;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
