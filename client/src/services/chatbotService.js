import { api } from './api';
import { normalizeApiError } from './apiError';

export const chatbotService = {
  sendMessage: async (message, history) => {
    try {
      const response = await api.post('/chatbot', { message, history });
      return response.data.data.reply;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },
};
