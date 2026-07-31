const STATUS_CONFIG = {
  submitted: { label: 'Submitted', tone: 'warning' },
  under_review: { label: 'Under Review', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
  withdrawn: { label: 'Withdrawn', tone: 'neutral' },
};

export function ApplicationStatusBadge({ status }) {
  const normalized = typeof status === 'string' ? status : '';
  const config = STATUS_CONFIG[normalized] || { label: normalized || 'Unknown', tone: 'neutral' };

  return (
    <span className={`status-badge status-badge--${config.tone}`}>
      <span className="status-badge__dot" aria-hidden="true" />
      {config.label}
    </span>
  );
}
