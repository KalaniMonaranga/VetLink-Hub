import { useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { browserNotificationService } from '../../services/browserNotificationService';

export function BrowserNotificationSettings() {
  const [permission, setPermission] = useState(browserNotificationService.getPermission());
  const [isRequesting, setIsRequesting] = useState(false);

  if (!browserNotificationService.isSupported()) {
    return null;
  }

  const handleEnable = async () => {
    if (isRequesting || permission !== 'default') return;
    setIsRequesting(true);
    try {
      const result = await browserNotificationService.requestPermission();
      setPermission(result);
    } finally {
      setIsRequesting(false);
    }
  };

  const statusText = {
    granted: 'Browser notifications are enabled.',
    denied: 'Browser notifications are blocked in your browser settings.',
    default: 'Get a browser notification for new activity when this tab is in the background.',
  }[permission];

  return (
    <div className="browser-notification-settings">
      <div className="browser-notification-settings__text">
        <h3>Browser notifications</h3>
        <p>{statusText}</p>
      </div>

      {permission === 'default' && (
        <button type="button" className="btn btn--primary" onClick={handleEnable} disabled={isRequesting}>
          <Bell aria-hidden="true" size={16} />
          {isRequesting ? 'Requesting...' : 'Enable Browser Notifications'}
        </button>
      )}

      {permission === 'denied' && (
        <span className="app-topbar__user-role">
          <BellOff aria-hidden="true" size={16} /> Blocked
        </span>
      )}
    </div>
  );
}
