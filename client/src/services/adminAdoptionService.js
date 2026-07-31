import { api } from './api';
import { normalizeApiError } from './apiError';

export const adminAdoptionService = {
  listAdoptionListings: async (params = {}) => {
    try {
      const response = await api.get('/admin/adoption-listings', { params });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getAdoptionListing: async (adoptionListingId) => {
    try {
      const response = await api.get(`/admin/adoption-listings/${adoptionListingId}`);
      return response.data.data.listing;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  suspendAdoptionListing: async (adoptionListingId, moderationReason) => {
    try {
      const response = await api.patch(`/admin/adoption-listings/${adoptionListingId}/suspend`, {
        moderationReason,
      });
      return response.data.data.listing;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  listAdoptionApplications: async (params = {}) => {
    try {
      const response = await api.get('/admin/adoption-applications', { params });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getAdoptionApplication: async (adoptionApplicationId) => {
    try {
      const response = await api.get(`/admin/adoption-applications/${adoptionApplicationId}`);
      return response.data.data.application;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
