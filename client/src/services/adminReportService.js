import { api } from './api';
import { normalizeApiError } from './apiError';

// Report generation/export responds with a raw CSV file body (not the JSON
// envelope) when the report's format is 'csv', so those calls use
// responseType 'blob' and return a Blob for the caller to save, rather than
// unwrapping response.data.data like every other JSON endpoint.
const downloadCsvBlob = async (path, payload) => {
  const response = payload
    ? await api.post(path, payload, { responseType: 'blob' })
    : await api.get(path, { responseType: 'blob' });
  return response.data;
};

export const adminReportService = {
  listReports: async (params = {}) => {
    try {
      const response = await api.get('/admin/reports', { params });
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getReport: async (reportId) => {
    try {
      const response = await api.get(`/admin/reports/${reportId}`);
      return response.data.data.report;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  generateReport: async (payload) => {
    try {
      if (payload.format === 'csv') {
        return { format: 'csv', blob: await downloadCsvBlob('/admin/reports/generate', payload) };
      }
      const response = await api.post('/admin/reports/generate', payload);
      return { format: 'json', report: response.data.data.report };
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  exportReport: async (reportId, format) => {
    try {
      if (format === 'csv') {
        return { format: 'csv', blob: await downloadCsvBlob(`/admin/reports/${reportId}/export`) };
      }
      const response = await api.get(`/admin/reports/${reportId}/export`);
      return { format: 'json', report: response.data.data.report };
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
