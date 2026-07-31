import { api } from './api';
import { normalizeApiError } from './apiError';

export const adminAppointmentService = {
  listAppointments: async (params = {}) => {
    try {
      const response = await api.get('/admin/appointments', { params });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getAppointment: async (appointmentId) => {
    try {
      const response = await api.get(`/admin/appointments/${appointmentId}`);
      return response.data.data.appointment;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
