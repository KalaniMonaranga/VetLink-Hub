import { useNotificationContext } from '../context/NotificationContext';

export function useNotificationRealtime() {
  return useNotificationContext();
}
