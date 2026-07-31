import { api } from './api';
import { normalizeApiError } from './apiError';

export const adminClinicService = {
  listAllClinics: async (params = {}) => {
    try {
      const response = await api.get('/admin/clinics/all', { params });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getClinic: async (clinicId) => {
    try {
      const response = await api.get(`/admin/clinics/all/${clinicId}`);
      return response.data.data.clinic;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  listPendingClinics: async () => {
    try {
      const response = await api.get('/admin/clinics/pending');
      return response.data.data.clinics;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  approveClinic: async (clinicId) => {
    try {
      const response = await api.patch(`/admin/clinics/${clinicId}/approve`);
      return response.data.data.clinic;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  rejectClinic: async (clinicId, rejectionReason) => {
    try {
      const response = await api.patch(`/admin/clinics/${clinicId}/reject`, { rejectionReason });
      return response.data.data.clinic;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  suspendClinic: async (clinicId) => {
    try {
      const response = await api.patch(`/admin/clinics/${clinicId}/suspend`);
      return response.data.data.clinic;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  reactivateClinic: async (clinicId) => {
    try {
      const response = await api.patch(`/admin/clinics/${clinicId}/reactivate`);
      return response.data.data.clinic;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
