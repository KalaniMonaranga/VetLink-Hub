const PREFERENCE_KEY = 'vetlink_browser_notifications_enabled';

export const browserNotificationService = {
  isSupported: () => typeof window !== 'undefined' && 'Notification' in window,

  getPermission: () => (browserNotificationService.isSupported() ? Notification.permission : 'unsupported'),

  getPreference: () => localStorage.getItem(PREFERENCE_KEY) === 'true',

  setPreference: (enabled) => {
    localStorage.setItem(PREFERENCE_KEY, enabled ? 'true' : 'false');
  },

  // Must only be invoked from a direct user gesture (a button click) — never
  // called automatically on mount or page load.
  requestPermission: async () => {
    if (!browserNotificationService.isSupported()) {
      return 'unsupported';
    }
    const result = await Notification.requestPermission();
    browserNotificationService.setPreference(result === 'granted');
    return result;
  },
};

// Title/message only — callers are responsible for keeping these free of
// medical details, symptoms, or private notes before they reach here.
export function maybeShowBrowserNotification(title, message) {
  if (!browserNotificationService.isSupported()) return;
  if (Notification.permission !== 'granted') return;
  if (!browserNotificationService.getPreference()) return;
  if (!document.hidden) return;

  try {
    // eslint-disable-next-line no-new
    new Notification(title, { body: message, tag: 'vetlink-notification' });
  } catch {
    // Some browsers throw if constructed outside a user-gesture context in
    // certain states; a missed browser notification is not user-facing
    // critical, so this fails silently.
  }
}
