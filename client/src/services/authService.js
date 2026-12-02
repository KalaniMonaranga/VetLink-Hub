import { api } from './api';

export const authService = {
  register: async (payload) => {
    const response = await api.post('/auth/register', payload);
    return response.data.data;
  },
  login: async (payload) => {
    const response = await api.post('/auth/login', payload);
    return response.data.data;
  },
  logout: async () => {
    await api.post('/auth/logout');
  },
  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data.data.user;
  },
  requestPasswordReset: async (email) => {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },
  resetPassword: async ({ token, newPassword, confirmPassword }) => {
    const response = await api.post('/auth/reset-password', {
      token,
      newPassword,
      confirmPassword,
    });
    return response.data;
  },
};
