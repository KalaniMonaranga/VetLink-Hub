const STATUS_CONFIG = {
  requested: { label: 'Requested', tone: 'warning' },
  confirmed: { label: 'Confirmed', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
  cancelled_by_owner: { label: 'Cancelled by you', tone: 'neutral' },
  cancelled_by_clinic: { label: 'Cancelled by clinic', tone: 'neutral' },
  completed: { label: 'Completed', tone: 'success' },
  no_show: { label: 'No-show', tone: 'danger' },
};

export function AppointmentStatusBadge({ status }) {
  const normalized = typeof status === 'string' ? status : '';
  const config = STATUS_CONFIG[normalized] || { label: normalized || 'Unknown', tone: 'neutral' };

  return (
    <span className={`appointment-status appointment-status--${config.tone}`}>{config.label}</span>
  );
}
