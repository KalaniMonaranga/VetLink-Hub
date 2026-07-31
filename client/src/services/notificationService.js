import { api } from './api';
import { normalizeApiError } from './apiError';

export const notificationService = {
  listNotifications: async () => {
    try {
      const response = await api.get('/notifications');
      return response.data.data.notifications;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getUnreadCount: async () => {
    try {
      const response = await api.get('/notifications/unread-count');
      return response.data.data.unreadCount;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  markAsRead: async (notificationId) => {
    try {
      const response = await api.patch(`/notifications/${notificationId}/read`);
      return response.data.data.notification;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  markAllAsRead: async () => {
    try {
      const response = await api.patch('/notifications/read-all');
      return response.data.data.modifiedCount;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
