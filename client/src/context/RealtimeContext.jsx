import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { connectSocket, disconnectSocket } from '../realtime/socketClient';

const RealtimeContext = createContext(null);

// Socket.IO's own reconnection already retries with backoff for transient
// failures. A "permanent" rejection (bad/expired token, suspended account)
// surfaces as a connect_error whose message matches one of these — further
// automatic reconnection attempts would just fail again, so we stop.
const PERMANENT_REJECTION_PATTERN = /token|expired|not active|suspended/i;

export function RealtimeProvider({ children }) {
  const { accessToken, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState(null);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const socketRef = useRef(null);

  const disconnect = useCallback(() => {
    disconnectSocket();
    socketRef.current = null;
    setSocket(null);
    setIsConnected(false);
    setConnectionError(null);
    setReconnectAttempts(0);
  }, []);

  const connect = useCallback(() => {
    if (!accessToken) {
      return;
    }

    const instance = connectSocket(accessToken);
    if (!instance) {
      return;
    }
    socketRef.current = instance;
    setSocket(instance);

    instance.on('connect', () => {
      setIsConnected(true);
      setConnectionError(null);
      setReconnectAttempts(0);
    });

    instance.on('disconnect', () => {
      setIsConnected(false);
    });

    instance.on('connect_error', (error) => {
      setIsConnected(false);
      setConnectionError(error.message);

      if (PERMANENT_REJECTION_PATTERN.test(error.message)) {
        instance.io.opts.reconnection = false;
        instance.disconnect();
      }
    });

    instance.io.on('reconnect_attempt', (attempt) => {
      setReconnectAttempts(attempt);
    });

    instance.io.on('reconnect', () => {
      setReconnectAttempts(0);
    });
  }, [accessToken]);

  useEffect(() => {
    if (isAuthenticated && accessToken) {
      connect();
    } else {
      disconnect();
    }

    return () => {
      // Only tear down on unmount of the provider itself (app shutdown) —
      // dependency-driven re-runs are handled by the branches above, since
      // connect() is idempotent for an unchanged token and disconnect()
      // already runs when accessToken/isAuthenticated flips to falsy.
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, accessToken]);

  useEffect(() => {
    return () => {
      disconnectSocket();
    };
  }, []);

  const value = useMemo(
    () => ({
      socket,
      isConnected,
      connectionError,
      reconnectAttempts,
      connect,
      disconnect,
    }),
    [socket, isConnected, connectionError, reconnectAttempts, connect, disconnect]
  );

  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}

export function useRealtimeContext() {
  const context = useContext(RealtimeContext);
  if (!context) {
    throw new Error('useRealtimeContext must be used within a RealtimeProvider');
  }
  return context;
}
