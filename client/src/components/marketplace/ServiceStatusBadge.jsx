const STATUS_CONFIG = {
  draft: { label: 'Draft', tone: 'neutral' },
  published: { label: 'Published', tone: 'success' },
  paused: { label: 'Paused', tone: 'warning' },
  rejected: { label: 'Rejected', tone: 'danger' },
};

export function ServiceStatusBadge({ status }) {
  const normalized = typeof status === 'string' ? status : '';
  const config = STATUS_CONFIG[normalized] || { label: normalized || 'Unknown', tone: 'neutral' };

  return (
    <span className={`status-badge status-badge--${config.tone}`}>
      <span className="status-badge__dot" aria-hidden="true" />
      {config.label}
    </span>
  );
}
