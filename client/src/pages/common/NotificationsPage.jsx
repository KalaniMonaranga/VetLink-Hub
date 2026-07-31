import { useMemo, useState } from 'react';
import { useNotificationRealtime } from '../../hooks/useNotificationRealtime';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { NotificationItem } from '../../components/notifications/NotificationItem';
import { BrowserNotificationSettings } from '../../components/notifications/BrowserNotificationSettings';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'read', label: 'Read' },
];

export function NotificationsPage() {
  const { notifications, isLoading, loadError, markAsRead, markAllAsRead, refresh } = useNotificationRealtime();
  const [activeFilter, setActiveFilter] = useState('all');

  const filtered = useMemo(() => {
    if (activeFilter === 'unread') return notifications.filter((n) => !n.isRead);
    if (activeFilter === 'read') return notifications.filter((n) => n.isRead);
    return notifications;
  }, [notifications, activeFilter]);

  const hasUnread = notifications.some((n) => !n.isRead);

  if (isLoading && notifications.length === 0) {
    return <AppLoader label="Loading notifications..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={refresh}
      />
    );
  }

  return (
    <div className="notifications-page">
      <div className="notifications-page__header">
        <div>
          <h2>Notifications</h2>
          <p>Updates about your appointments, bookings, and account activity.</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={markAllAsRead} disabled={!hasUnread}>
          Mark all read
        </button>
      </div>

      <BrowserNotificationSettings />

      <div className="notifications-page__filters" role="tablist" aria-label="Filter notifications">
        {FILTERS.map((filter) => (
          <button
            key={filter.key}
            type="button"
            role="tab"
            aria-selected={activeFilter === filter.key}
            className={`notifications-page__filter${
              activeFilter === filter.key ? ' notifications-page__filter--active' : ''
            }`}
            onClick={() => setActiveFilter(filter.key)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={activeFilter === 'all' ? 'No notifications yet' : `No ${activeFilter} notifications`}
          message="You'll see updates here as things happen on your account."
        />
      ) : (
        <ul className="notifications-page__list">
          {filtered.map((notification) => (
            <li key={notification.notificationId}>
              <NotificationItem notification={notification} onMarkRead={markAsRead} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
