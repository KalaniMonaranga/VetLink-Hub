import { api } from './api';
import { normalizeApiError } from './apiError';

export const adminMarketplaceService = {
  listServiceListings: async (params = {}) => {
    try {
      const response = await api.get('/admin/marketplace/services', { params });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getServiceListing: async (serviceListingId) => {
    try {
      const response = await api.get(`/admin/marketplace/services/${serviceListingId}`);
      return response.data.data.listing;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  suspendServiceListing: async (serviceListingId, moderationReason) => {
    try {
      const response = await api.patch(`/admin/marketplace/services/${serviceListingId}/suspend`, {
        moderationReason,
      });
      return response.data.data.listing;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  listServiceBookings: async (params = {}) => {
    try {
      const response = await api.get('/admin/marketplace/bookings', { params });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getServiceBooking: async (serviceBookingId) => {
    try {
      const response = await api.get(`/admin/marketplace/bookings/${serviceBookingId}`);
      return response.data.data.booking;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
