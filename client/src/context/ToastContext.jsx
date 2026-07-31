import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const ToastContext = createContext(null);

const DEFAULT_DURATION_MS = 5000;
const MAX_VISIBLE_TOASTS = 4;
let idCounter = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());
  const recentSignatures = useRef(new Map());

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const showToast = useCallback(
    ({ variant = 'info', title, message, duration = DEFAULT_DURATION_MS, dedupeKey }) => {
      // Collapses rapid duplicate toasts (e.g. the same background-sync
      // event firing twice) instead of flooding the tray.
      const signature = dedupeKey || `${variant}:${title}:${message}`;
      const now = Date.now();
      const lastShownAt = recentSignatures.current.get(signature);
      if (lastShownAt && now - lastShownAt < 2000) {
        return null;
      }
      recentSignatures.current.set(signature, now);

      const id = `toast-${++idCounter}`;
      setToasts((current) => {
        const next = [...current, { id, variant, title, message }];
        return next.length > MAX_VISIBLE_TOASTS ? next.slice(next.length - MAX_VISIBLE_TOASTS) : next;
      });

      if (duration > 0) {
        const timer = setTimeout(() => dismissToast(id), duration);
        timers.current.set(id, timer);
      }

      return id;
    },
    [dismissToast]
  );

  const value = useMemo(
    () => ({
      toasts,
      showToast,
      dismissToast,
      success: (title, message, options) => showToast({ variant: 'success', title, message, ...options }),
      info: (title, message, options) => showToast({ variant: 'info', title, message, ...options }),
      warning: (title, message, options) => showToast({ variant: 'warning', title, message, ...options }),
      error: (title, message, options) => showToast({ variant: 'error', title, message, ...options }),
    }),
    [toasts, showToast, dismissToast]
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToastContext() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToastContext must be used within a ToastProvider');
  }
  return context;
}
