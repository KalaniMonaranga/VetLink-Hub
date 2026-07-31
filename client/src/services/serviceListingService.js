import { api } from './api';
import { normalizeApiError } from './apiError';

export const serviceListingService = {
  createListing: async (payload) => {
    try {
      const response = await api.post('/provider/services', payload);
      return response.data.data.listing;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  listMyListings: async () => {
    try {
      const response = await api.get('/provider/services');
      return response.data.data.listings;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getMyListing: async (serviceListingId) => {
    try {
      const response = await api.get(`/provider/services/${serviceListingId}`);
      return response.data.data.listing;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  updateListing: async (serviceListingId, payload) => {
    try {
      const response = await api.patch(`/provider/services/${serviceListingId}`, payload);
      return response.data.data.listing;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  publishListing: async (serviceListingId) => {
    try {
      const response = await api.patch(`/provider/services/${serviceListingId}/publish`);
      return response.data.data.listing;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  pauseListing: async (serviceListingId) => {
    try {
      const response = await api.patch(`/provider/services/${serviceListingId}/pause`);
      return response.data.data.listing;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  reactivateListing: async (serviceListingId) => {
    try {
      const response = await api.patch(`/provider/services/${serviceListingId}/reactivate`);
      return response.data.data.listing;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  deactivateListing: async (serviceListingId) => {
    try {
      await api.delete(`/provider/services/${serviceListingId}`);
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  searchMarketplace: async (params = {}) => {
    try {
      const response = await api.get('/marketplace/services', { params });
      return response.data.data.listings;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getPublicListing: async (serviceListingId) => {
    try {
      const response = await api.get(`/marketplace/services/${serviceListingId}`);
      return response.data.data.listing;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  listPublicListingsForProvider: async (providerId) => {
    try {
      const response = await api.get(`/marketplace/providers/${providerId}/services`);
      return response.data.data.listings;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
