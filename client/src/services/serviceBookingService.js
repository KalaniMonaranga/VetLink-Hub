import { api } from './api';
import { normalizeApiError } from './apiError';

export const serviceBookingService = {
  createBooking: async (petId, payload) => {
    try {
      const response = await api.post(`/pets/${petId}/service-bookings`, payload);
      return response.data.data.booking;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  listMyBookings: async () => {
    try {
      const response = await api.get('/service-bookings');
      return response.data.data.bookings;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getMyBooking: async (serviceBookingId) => {
    try {
      const response = await api.get(`/service-bookings/${serviceBookingId}`);
      return response.data.data.booking;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  cancelBookingAsOwner: async (serviceBookingId, cancellationReason) => {
    try {
      const response = await api.patch(`/service-bookings/${serviceBookingId}/cancel`, { cancellationReason });
      return response.data.data.booking;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  listBookingsForProvider: async () => {
    try {
      const response = await api.get('/provider/service-bookings');
      return response.data.data.bookings;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getBookingForProvider: async (serviceBookingId) => {
    try {
      const response = await api.get(`/provider/service-bookings/${serviceBookingId}`);
      return response.data.data.booking;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  acceptBooking: async (serviceBookingId) => {
    try {
      const response = await api.patch(`/provider/service-bookings/${serviceBookingId}/accept`);
      return response.data.data.booking;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  rejectBooking: async (serviceBookingId, rejectionReason) => {
    try {
      const response = await api.patch(`/provider/service-bookings/${serviceBookingId}/reject`, { rejectionReason });
      return response.data.data.booking;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  startBooking: async (serviceBookingId) => {
    try {
      const response = await api.patch(`/provider/service-bookings/${serviceBookingId}/start`);
      return response.data.data.booking;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  completeBooking: async (serviceBookingId) => {
    try {
      const response = await api.patch(`/provider/service-bookings/${serviceBookingId}/complete`);
      return response.data.data.booking;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  cancelBookingAsProvider: async (serviceBookingId, cancellationReason) => {
    try {
      const response = await api.patch(`/provider/service-bookings/${serviceBookingId}/cancel`, { cancellationReason });
      return response.data.data.booking;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
