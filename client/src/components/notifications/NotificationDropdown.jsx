import { Link } from 'react-router-dom';
import { AppLoader } from '../common/AppLoader';
import { NotificationItem } from './NotificationItem';

const RECENT_COUNT = 8;

export function NotificationDropdown({ notifications, isLoading, loadError, onMarkRead, onMarkAllRead, homePath }) {
  const recent = notifications.slice(0, RECENT_COUNT);
  const hasUnread = notifications.some((n) => !n.isRead);

  return (
    <div className="notification-dropdown" role="menu" aria-label="Recent notifications">
      <div className="notification-dropdown__header">
        <p className="notification-dropdown__title">Notifications</p>
        <button
          type="button"
          className="notification-dropdown__mark-all"
          onClick={onMarkAllRead}
          disabled={!hasUnread}
        >
          Mark all read
        </button>
      </div>

      {isLoading && (
        <div className="notification-dropdown__state">
          <AppLoader label="Loading notifications..." />
        </div>
      )}

      {!isLoading && loadError && (
        <div className="notification-dropdown__state" role="alert">
          {loadError.message || 'Unable to load notifications.'}
        </div>
      )}

      {!isLoading && !loadError && recent.length === 0 && (
        <div className="notification-dropdown__state">You&apos;re all caught up.</div>
      )}

      {!isLoading && !loadError && recent.length > 0 && (
        <ul className="notification-dropdown__list">
          {recent.map((notification) => (
            <li key={notification.notificationId} role="none">
              <NotificationItem notification={notification} onMarkRead={onMarkRead} />
            </li>
          ))}
        </ul>
      )}

      <div className="notification-dropdown__footer">
        <Link to={`${homePath}/notifications`}>View all notifications</Link>
      </div>
    </div>
  );
}
