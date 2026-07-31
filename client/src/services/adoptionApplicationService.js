import { api } from './api';
import { normalizeApiError } from './apiError';

export const adoptionApplicationService = {
  createApplication: async (adoptionListingId, payload) => {
    try {
      const response = await api.post(`/adoptions/${adoptionListingId}/applications`, payload);
      return response.data.data.application;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  listMyApplications: async () => {
    try {
      const response = await api.get('/adoption-applications');
      return response.data.data.applications;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getMyApplication: async (adoptionApplicationId) => {
    try {
      const response = await api.get(`/adoption-applications/${adoptionApplicationId}`);
      return response.data.data.application;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  withdrawApplication: async (adoptionApplicationId) => {
    try {
      const response = await api.patch(`/adoption-applications/${adoptionApplicationId}/withdraw`);
      return response.data.data.application;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  listApplicationsForProvider: async () => {
    try {
      const response = await api.get('/provider/adoption-applications');
      return response.data.data.applications;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getApplicationForProvider: async (adoptionApplicationId) => {
    try {
      const response = await api.get(`/provider/adoption-applications/${adoptionApplicationId}`);
      return response.data.data.application;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  markUnderReview: async (adoptionApplicationId) => {
    try {
      const response = await api.patch(`/provider/adoption-applications/${adoptionApplicationId}/review`);
      return response.data.data.application;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  approveApplication: async (adoptionApplicationId) => {
    try {
      const response = await api.patch(`/provider/adoption-applications/${adoptionApplicationId}/approve`);
      return response.data.data.application;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  rejectApplication: async (adoptionApplicationId, rejectionReason) => {
    try {
      const response = await api.patch(`/provider/adoption-applications/${adoptionApplicationId}/reject`, {
        rejectionReason,
      });
      return response.data.data.application;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
