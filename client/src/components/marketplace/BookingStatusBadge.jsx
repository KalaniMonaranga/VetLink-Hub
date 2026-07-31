const STATUS_CONFIG = {
  requested: { label: 'Requested', tone: 'warning' },
  accepted: { label: 'Accepted', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
  in_progress: { label: 'In Progress', tone: 'success' },
  completed: { label: 'Completed', tone: 'success' },
  cancelled_by_owner: { label: 'Cancelled by you', tone: 'neutral' },
  cancelled_by_provider: { label: 'Cancelled by provider', tone: 'neutral' },
};

export function BookingStatusBadge({ status }) {
  const normalized = typeof status === 'string' ? status : '';
  const config = STATUS_CONFIG[normalized] || { label: normalized || 'Unknown', tone: 'neutral' };

  return (
    <span className={`status-badge status-badge--${config.tone}`}>
      <span className="status-badge__dot" aria-hidden="true" />
      {config.label}
    </span>
  );
}
