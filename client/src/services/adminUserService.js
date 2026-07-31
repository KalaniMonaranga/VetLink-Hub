import { api } from './api';
import { normalizeApiError } from './apiError';

export const adminUserService = {
  listUsers: async (params = {}) => {
    try {
      const response = await api.get('/admin/users', { params });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getUser: async (userId) => {
    try {
      const response = await api.get(`/admin/users/${userId}`);
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  suspendUser: async (userId, reason) => {
    try {
      const response = await api.patch(`/admin/users/${userId}/suspend`, { reason });
      return response.data.data.user;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  reactivateUser: async (userId) => {
    try {
      const response = await api.patch(`/admin/users/${userId}/reactivate`);
      return response.data.data.user;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
