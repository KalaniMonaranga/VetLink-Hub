import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { useToast } from '../hooks/useToast';
import { useSocketEvent } from '../hooks/useSocketEvent';
import { notificationService } from '../services/notificationService';
import { SOCKET_EVENTS } from '../realtime/socketEvents';
import { claimEvent, onTabMessage, broadcastMarkRead } from '../realtime/tabCoordinator';
import { maybeShowBrowserNotification } from '../services/browserNotificationService';

const NotificationContext = createContext(null);

const RECENT_LIST_LIMIT = 20;

// Only fields the UI actually needs to render safely as text. Anything else
// on the wire payload (there shouldn't be anything sensitive per the backend
// contract, but this is a defense-in-depth allowlist) is dropped here.
function sanitizeNotification(raw) {
  if (!raw || typeof raw !== 'object' || !raw.notificationId) {
    return null;
  }
  return {
    notificationId: raw.notificationId,
    type: typeof raw.type === 'string' ? raw.type : 'general',
    title: typeof raw.title === 'string' ? raw.title : 'Notification',
    message: typeof raw.message === 'string' ? raw.message : '',
    relatedEntityType: typeof raw.relatedEntityType === 'string' ? raw.relatedEntityType : null,
    relatedEntityId: typeof raw.relatedEntityId === 'string' ? raw.relatedEntityId : null,
    isRead: Boolean(raw.isRead),
    createdAt: raw.createdAt || raw.scheduledFor || new Date().toISOString(),
  };
}

export function NotificationProvider({ children }) {
  const { isAuthenticated, logout, user } = useAuth();
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const processedIds = useRef(new Set());

  const loadNotifications = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [list, count] = await Promise.all([
        notificationService.listNotifications(),
        notificationService.getUnreadCount(),
      ]);
      setNotifications(Array.isArray(list) ? list : []);
      setUnreadCount(count || 0);
    } catch (error) {
      setLoadError(error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      loadNotifications();
    } else {
      setNotifications([]);
      setUnreadCount(0);
      processedIds.current.clear();
    }
  }, [isAuthenticated, loadNotifications]);

  // Other tabs broadcast a logout so every open tab signed in as that same
  // user returns to the login screen together, without polling for auth
  // state. Tabs signed in as a different user/role are left alone, so
  // logging out (or switching accounts) in one tab never affects a
  // different role's session open in another tab.
  useEffect(() => {
    return onTabMessage((message) => {
      if (message.kind === 'logout' && message.userId && message.userId === user?._id) {
        logout();
      }
      if (message.kind === 'notification-read') {
        setNotifications((current) =>
          current.map((n) => (n.notificationId === message.notificationId ? { ...n, isRead: true } : n))
        );
      }
    });
  }, [logout, user]);

  const markAsRead = useCallback(async (notificationId) => {
    setNotifications((current) =>
      current.map((n) => (n.notificationId === notificationId ? { ...n, isRead: true } : n))
    );
    try {
      await notificationService.markAsRead(notificationId);
      broadcastMarkRead(notificationId);
    } catch {
      // The next notification:unread-count / REST refresh reconciles state
      // if this optimistic update turns out to be wrong.
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    setNotifications((current) => current.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    try {
      await notificationService.markAllAsRead();
    } catch {
      loadNotifications();
    }
  }, [loadNotifications]);

  useSocketEvent(
    SOCKET_EVENTS.NOTIFICATION_NEW,
    useCallback(
      (payload) => {
        const notification = sanitizeNotification(payload);
        if (!notification || processedIds.current.has(notification.notificationId)) {
          return;
        }
        processedIds.current.add(notification.notificationId);

        setNotifications((current) => {
          if (current.some((n) => n.notificationId === notification.notificationId)) {
            return current;
          }
          return [notification, ...current].slice(0, RECENT_LIST_LIMIT);
        });
        setUnreadCount((current) => current + 1);

        const isFirstTabToClaim = claimEvent(notification.notificationId);
        if (isFirstTabToClaim) {
          toast.info(notification.title, notification.message, { dedupeKey: notification.notificationId });
          if (document.hidden) {
            maybeShowBrowserNotification(notification.title, notification.message);
          }
        }
      },
      [toast]
    )
  );

  useSocketEvent(
    SOCKET_EVENTS.NOTIFICATION_READ,
    useCallback((payload) => {
      if (!payload?.notificationId) return;
      setNotifications((current) =>
        current.map((n) => (n.notificationId === payload.notificationId ? { ...n, isRead: true } : n))
      );
    }, [])
  );

  useSocketEvent(
    SOCKET_EVENTS.NOTIFICATION_UNREAD_COUNT,
    useCallback((payload) => {
      if (typeof payload?.unreadCount === 'number') {
        setUnreadCount(payload.unreadCount);
      }
    }, [])
  );

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      isLoading,
      loadError,
      refresh: loadNotifications,
      markAsRead,
      markAllAsRead,
    }),
    [notifications, unreadCount, isLoading, loadError, loadNotifications, markAsRead, markAllAsRead]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotificationContext() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotificationContext must be used within a NotificationProvider');
  }
  return context;
}
