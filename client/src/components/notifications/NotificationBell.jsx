import { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotificationRealtime } from '../../hooks/useNotificationRealtime';
import { ROLE_HOME_PATH } from '../../config/roles';
import { UnreadBadge } from './UnreadBadge';
import { NotificationDropdown } from './NotificationDropdown';

export function NotificationBell() {
  const { user } = useAuth();
  const { notifications, unreadCount, isLoading, loadError, markAsRead, markAllAsRead, refresh } =
    useNotificationRealtime();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const buttonRef = useRef(null);

  const toggleOpen = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next) {
      refresh();
    }
  };

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const homePath = ROLE_HOME_PATH[user?.role] || '';

  return (
    <div className="notification-bell" ref={containerRef}>
      <button
        type="button"
        ref={buttonRef}
        className="notification-bell__button"
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={toggleOpen}
      >
        <Bell aria-hidden="true" size={20} />
        <UnreadBadge count={unreadCount} />
      </button>

      {isOpen && (
        <NotificationDropdown
          notifications={notifications}
          isLoading={isLoading}
          loadError={loadError}
          onMarkRead={markAsRead}
          onMarkAllRead={markAllAsRead}
          homePath={homePath}
        />
      )}
    </div>
  );
}
