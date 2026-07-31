import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { resolveNotificationLink } from '../../config/notificationLinks';

const RELATIVE_UNITS = [
  ['year', 31536000],
  ['month', 2592000],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
];

function formatRelativeTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000);
  const absSeconds = Math.abs(diffSeconds);

  if (absSeconds < 60) {
    return 'just now';
  }

  const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  for (const [unit, secondsInUnit] of RELATIVE_UNITS) {
    if (absSeconds >= secondsInUnit) {
      return formatter.format(Math.round(diffSeconds / secondsInUnit), unit);
    }
  }
  return formatter.format(diffSeconds, 'second');
}

export function NotificationItem({ notification, onMarkRead }) {
  const { user } = useAuth();
  const href = resolveNotificationLink(user?.role, notification);
  const relativeTime = formatRelativeTime(notification.createdAt);
  const absoluteTime = new Date(notification.createdAt).toLocaleString();

  const handleClick = () => {
    if (!notification.isRead) {
      onMarkRead(notification.notificationId);
    }
  };

  const content = (
    <div className="notification-item__row">
      <span
        className={`notification-item__dot${notification.isRead ? ' notification-item__dot--read' : ''}`}
        aria-hidden="true"
      />
      <div className="notification-item__body">
        <p className="notification-item__title">{notification.title}</p>
        {notification.message && <p className="notification-item__message">{notification.message}</p>}
        <time className="notification-item__time" dateTime={notification.createdAt} title={absoluteTime}>
          {relativeTime}
        </time>
        <span className="notification-item__status">
          {notification.isRead ? 'Read' : 'Unread'} notification
        </span>
      </div>
    </div>
  );

  if (href) {
    return (
      <Link to={href} className="notification-item" onClick={handleClick}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" className="notification-item" onClick={handleClick}>
      {content}
    </button>
  );
}
