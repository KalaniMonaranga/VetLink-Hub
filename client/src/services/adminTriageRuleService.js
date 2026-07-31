import { api } from './api';
import { normalizeApiError } from './apiError';

export const adminTriageRuleService = {
  listRules: async (filters = {}) => {
    try {
      const response = await api.get('/admin/triage-rules', { params: filters });
      return response.data.data.rules;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getRule: async (ruleId) => {
    try {
      const response = await api.get(`/admin/triage-rules/${ruleId}`);
      return response.data.data.rule;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getRuleVersions: async (ruleId) => {
    try {
      const response = await api.get(`/admin/triage-rules/${ruleId}/versions`);
      return response.data.data.versions;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  createRule: async (payload) => {
    try {
      const response = await api.post('/admin/triage-rules', payload);
      return response.data.data.rule;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  updateRule: async (ruleId, payload) => {
    try {
      const response = await api.patch(`/admin/triage-rules/${ruleId}`, payload);
      return response.data.data.rule;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  activateRule: async (ruleId) => {
    try {
      const response = await api.patch(`/admin/triage-rules/${ruleId}/activate`);
      return response.data.data.rule;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  deactivateRule: async (ruleId) => {
    try {
      const response = await api.patch(`/admin/triage-rules/${ruleId}/deactivate`);
      return response.data.data.rule;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
