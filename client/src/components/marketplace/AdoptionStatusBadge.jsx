const STATUS_CONFIG = {
  draft: { label: 'Draft', tone: 'neutral' },
  published: { label: 'Published', tone: 'success' },
  reserved: { label: 'Reserved', tone: 'warning' },
  adopted: { label: 'Adopted', tone: 'success' },
  closed: { label: 'Closed', tone: 'neutral' },
};

export function AdoptionStatusBadge({ status }) {
  const normalized = typeof status === 'string' ? status : '';
  const config = STATUS_CONFIG[normalized] || { label: normalized || 'Unknown', tone: 'neutral' };

  return (
    <span className={`status-badge status-badge--${config.tone}`}>
      <span className="status-badge__dot" aria-hidden="true" />
      {config.label}
    </span>
  );
}
