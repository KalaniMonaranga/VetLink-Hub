import { api } from './api';
import { normalizeApiError } from './apiError';

export const adminAuditLogService = {
  listAuditLogs: async (params = {}) => {
    try {
      const response = await api.get('/admin/audit-logs', { params });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getAuditLog: async (auditLogId) => {
    try {
      const response = await api.get(`/admin/audit-logs/${auditLogId}`);
      return response.data.data.auditLog;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  listAuditLogsForEntity: async (entityType, entityId, params = {}) => {
    try {
      const response = await api.get(`/admin/audit-logs/entity/${entityType}/${entityId}`, { params });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  listAuditLogsForActor: async (userId, params = {}) => {
    try {
      const response = await api.get(`/admin/audit-logs/actor/${userId}`, { params });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
