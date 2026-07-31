export function UnreadBadge({ count }) {
  if (!count || count <= 0) {
    return null;
  }

  const display = count > 99 ? '99+' : String(count);

  return (
    <span className="unread-badge" aria-hidden="true">
      {display}
      <span className="notification-item__status">{count} unread notifications</span>
    </span>
  );
}
