import axios from 'axios';
import { API_BASE_URL } from '../config/env';
import { tokenStorage } from './tokenStorage';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

const ACCOUNT_BLOCKED_MESSAGE = 'Your account is not active';
export const ACCOUNT_BLOCKED_EVENT = 'vetlink:account-blocked';
export const SESSION_EXPIRED_EVENT = 'vetlink:session-expired';
export const TOKEN_REFRESHED_EVENT = 'vetlink:token-refreshed';

api.interceptors.request.use((config) => {
  const accessToken = tokenStorage.getAccessToken();
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

let refreshPromise = null;

async function refreshAccessToken() {
  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) {
    throw new Error('No refresh token available');
  }

  const response = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });
  const { accessToken, refreshToken: nextRefreshToken } = response.data.data;
  tokenStorage.setTokens(accessToken, nextRefreshToken);
  // AuthContext (and anything derived from its accessToken state, like the
  // realtime socket connection) only learns about a token issued outside of
  // login/register/restoreSession via this event.
  window.dispatchEvent(new CustomEvent(TOKEN_REFRESHED_EVENT, { detail: { accessToken } }));
  return accessToken;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const isAuthEndpoint = originalRequest?.url?.includes('/auth/');

    if (status === 403 && error.response?.data?.message === ACCOUNT_BLOCKED_MESSAGE) {
      tokenStorage.clearTokens();
      window.dispatchEvent(new CustomEvent(ACCOUNT_BLOCKED_EVENT));
      return Promise.reject(error);
    }

    if (status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true;
      try {
        refreshPromise = refreshPromise || refreshAccessToken();
        const accessToken = await refreshPromise;
        refreshPromise = null;
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        refreshPromise = null;
        tokenStorage.clearTokens();
        window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);
