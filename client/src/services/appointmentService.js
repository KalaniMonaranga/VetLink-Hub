import { api } from './api';
import { normalizeApiError } from './apiError';

export const appointmentService = {
  getOwnerAppointments: async () => {
    try {
      const response = await api.get('/appointments');
      return response.data.data.appointments;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getAppointment: async (appointmentId) => {
    try {
      const response = await api.get(`/appointments/${appointmentId}`);
      return response.data.data.appointment;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  createAppointment: async (petId, payload) => {
    try {
      const response = await api.post(`/pets/${petId}/appointments`, payload);
      return response.data.data.appointment;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  rescheduleAppointment: async (appointmentId, payload) => {
    try {
      const response = await api.patch(`/appointments/${appointmentId}/reschedule`, payload);
      return response.data.data.appointment;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  cancelAppointment: async (appointmentId, cancellationReason) => {
    try {
      const response = await api.patch(`/appointments/${appointmentId}/cancel`, { cancellationReason });
      return response.data.data.appointment;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getClinic: async (clinicId) => {
    try {
      const response = await api.get(`/clinics/${clinicId}`);
      return response.data.data.clinic;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getClinicAvailability: async (clinicId, params) => {
    try {
      const response = await api.get(`/clinics/${clinicId}/availability`, { params });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getClinicAppointments: async (clinicId, params) => {
    try {
      const response = await api.get(`/clinics/${clinicId}/appointments`, { params });
      return response.data.data.appointments;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
