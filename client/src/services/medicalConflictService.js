import { api } from './api';
import { normalizeApiError } from './apiError';

export const medicalConflictService = {
  checkConflicts: async (petId, items) => {
    try {
      const response = await api.post(`/pets/${petId}/prescriptions/check-conflicts`, { items });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getPetConflictAlerts: async (petId) => {
    try {
      const response = await api.get(`/pets/${petId}/conflict-alerts`);
      return response.data.data.alerts;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  acknowledgeConflictAlert: async (conflictAlertId, acknowledgementNote) => {
    try {
      const response = await api.patch(`/conflict-alerts/${conflictAlertId}/acknowledge`, {
        acknowledgementNote,
      });
      return response.data.data.alert;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
