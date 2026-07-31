import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';
import { tokenStorage } from '../services/tokenStorage';
import { normalizeApiError } from '../services/apiError';
import { ACCOUNT_BLOCKED_EVENT, SESSION_EXPIRED_EVENT, TOKEN_REFRESHED_EVENT } from '../services/api';

const AuthContext = createContext(null);

const BLOCKED_ACCOUNT_STATUSES = ['suspended', 'rejected', 'deactivated'];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(() => tokenStorage.getAccessToken());
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [blockedStatus, setBlockedStatus] = useState(null);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const restoreSession = useCallback(async () => {
    if (!tokenStorage.getAccessToken()) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const currentUser = await authService.getMe();
      setUser(currentUser);
      setAccessToken(tokenStorage.getAccessToken());
      setBlockedStatus(null);
    } catch (error) {
      const normalized = normalizeApiError(error);
      tokenStorage.clearTokens();
      setUser(null);
      setAccessToken(null);
      if (normalized.status === 403) {
        setBlockedStatus('suspended');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    restoreSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handleAccountBlocked = () => {
      setUser(null);
      setAccessToken(null);
      setBlockedStatus('suspended');
    };

    const handleSessionExpired = () => {
      setUser(null);
      setAccessToken(null);
    };

    const handleTokenRefreshed = (event) => {
      setAccessToken(event.detail.accessToken);
    };

    window.addEventListener(ACCOUNT_BLOCKED_EVENT, handleAccountBlocked);
    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    window.addEventListener(TOKEN_REFRESHED_EVENT, handleTokenRefreshed);
    return () => {
      window.removeEventListener(ACCOUNT_BLOCKED_EVENT, handleAccountBlocked);
      window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
      window.removeEventListener(TOKEN_REFRESHED_EVENT, handleTokenRefreshed);
    };
  }, []);

  const login = useCallback(async (credentials) => {
    setAuthError(null);
    let loggedInUser;
    let newAccessToken;
    let refreshToken;
    try {
      ({ user: loggedInUser, accessToken: newAccessToken, refreshToken } = await authService.login(credentials));
    } catch (error) {
      const normalized = normalizeApiError(error);
      setAuthError(normalized);
      throw normalized;
    }

    if (BLOCKED_ACCOUNT_STATUSES.includes(loggedInUser.accountStatus)) {
      setUser(null);
      setAccessToken(null);
      setBlockedStatus(loggedInUser.accountStatus);
      const blockedError = { status: 403, message: 'Your account is not active.', details: null, requestId: null };
      setAuthError(blockedError);
      throw blockedError;
    }

    tokenStorage.setTokens(newAccessToken, refreshToken);
    setUser(loggedInUser);
    setAccessToken(newAccessToken);
    setBlockedStatus(null);
    return loggedInUser;
  }, []);

  const register = useCallback(async (payload) => {
    setAuthError(null);
    try {
      const { user: registeredUser, accessToken: newAccessToken, refreshToken } = await authService.register(payload);
      tokenStorage.setTokens(newAccessToken, refreshToken);
      setUser(registeredUser);
      setAccessToken(newAccessToken);
      setBlockedStatus(null);
      return registeredUser;
    } catch (error) {
      const normalized = normalizeApiError(error);
      setAuthError(normalized);
      throw normalized;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Session is cleared client-side regardless of logout-call outcome.
    } finally {
      tokenStorage.clearTokens();
      setUser(null);
      setAccessToken(null);
      setBlockedStatus(null);
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const currentUser = await authService.getMe();
      setUser(currentUser);
      return currentUser;
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (normalized.status === 403) {
        setBlockedStatus('suspended');
      }
      throw normalized;
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      accessToken,
      isAuthenticated: Boolean(user),
      isLoading,
      authError,
      blockedStatus,
      login,
      register,
      logout,
      restoreSession,
      refreshSession,
      clearAuthError,
    }),
    [user, accessToken, isLoading, authError, blockedStatus, login, register, logout, restoreSession, refreshSession, clearAuthError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
