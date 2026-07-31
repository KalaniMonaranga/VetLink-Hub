import { api } from './api';
import { normalizeApiError } from './apiError';

export const triageService = {
  assessPublic: async (payload) => {
    try {
      const response = await api.post('/triage/assess', payload);
      return response.data.data;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  assessForPet: async (petId, payload) => {
    try {
      const response = await api.post(`/pets/${petId}/triage-assessments`, payload);
      return response.data.data.assessment;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getAssessmentsForPet: async (petId) => {
    try {
      const response = await api.get(`/pets/${petId}/triage-assessments`);
      return response.data.data.assessments;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  getAssessmentById: async (triageAssessmentId) => {
    try {
      const response = await api.get(`/triage-assessments/${triageAssessmentId}`);
      return response.data.data.assessment;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  createEmergencyRequestFromAssessment: async (triageAssessmentId, payload) => {
    try {
      const response = await api.post(
        `/triage-assessments/${triageAssessmentId}/create-emergency-request`,
        payload
      );
      return response.data.data.emergencyRequest;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
