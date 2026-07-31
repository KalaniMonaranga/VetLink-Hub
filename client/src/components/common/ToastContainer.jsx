import { useEffect } from 'react';
import { X, CheckCircle2, Info, AlertTriangle, AlertCircle } from 'lucide-react';
import { useToast } from '../../hooks/useToast';

const ICONS = {
  success: CheckCircle2,
  info: Info,
  warning: AlertTriangle,
  error: AlertCircle,
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  useEffect(() => {
    if (toasts.length === 0) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        dismissToast(toasts[toasts.length - 1].id);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [toasts, dismissToast]);

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div className="toast-container" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => {
        const Icon = ICONS[toast.variant] || Info;
        return (
          <div key={toast.id} className={`toast toast--${toast.variant}`} role="status">
            <Icon aria-hidden="true" size={18} className="toast__icon" />
            <div className="toast__body">
              {toast.title && <p className="toast__title">{toast.title}</p>}
              {toast.message && <p className="toast__message">{toast.message}</p>}
            </div>
            <button
              type="button"
              className="toast__dismiss"
              aria-label="Dismiss notification"
              onClick={() => dismissToast(toast.id)}
            >
              <X aria-hidden="true" size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
