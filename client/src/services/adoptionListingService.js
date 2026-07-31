import { api } from './api';
import { normalizeApiError } from './apiError';

export const adoptionListingService = {
  createListing: async (payload) => {
    try {
      const response = await api.post('/provider/adoption-listings', payload);
      return response.data.data.listing;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  listMyListings: async () => {
    try {
      const response = await api.get('/provider/adoption-listings');
      return response.data.data.listings;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getMyListing: async (adoptionListingId) => {
    try {
      const response = await api.get(`/provider/adoption-listings/${adoptionListingId}`);
      return response.data.data.listing;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  updateListing: async (adoptionListingId, payload) => {
    try {
      const response = await api.patch(`/provider/adoption-listings/${adoptionListingId}`, payload);
      return response.data.data.listing;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  publishListing: async (adoptionListingId) => {
    try {
      const response = await api.patch(`/provider/adoption-listings/${adoptionListingId}/publish`);
      return response.data.data.listing;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  closeListing: async (adoptionListingId) => {
    try {
      const response = await api.patch(`/provider/adoption-listings/${adoptionListingId}/close`);
      return response.data.data.listing;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  markAdopted: async (adoptionListingId) => {
    try {
      const response = await api.patch(`/provider/adoption-listings/${adoptionListingId}/mark-adopted`);
      return response.data.data.listing;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  searchAdoptions: async (params = {}) => {
    try {
      const response = await api.get('/adoptions', { params });
      return response.data.data.listings;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getPublicListing: async (adoptionListingId) => {
    try {
      const response = await api.get(`/adoptions/${adoptionListingId}`);
      return response.data.data.listing;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
