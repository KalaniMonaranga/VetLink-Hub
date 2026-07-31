const STATUS_CONFIG = {
  active: { label: 'Active', tone: 'success' },
  inactive: { label: 'Inactive', tone: 'neutral' },
  approved: { label: 'Approved', tone: 'success' },
  pending: { label: 'Pending', tone: 'warning' },
  submitted: { label: 'Submitted', tone: 'warning' },
  rejected: { label: 'Rejected', tone: 'danger' },
  suspended: { label: 'Suspended', tone: 'danger' },
  draft: { label: 'Draft', tone: 'warning' },
  signed: { label: 'Signed', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
  // Review moderation
  published: { label: 'Published', tone: 'success' },
  hidden: { label: 'Hidden', tone: 'neutral' },
  flagged: { label: 'Flagged', tone: 'danger' },
  // Service listing / adoption listing
  paused: { label: 'Paused', tone: 'warning' },
  reserved: { label: 'Reserved', tone: 'warning' },
  adopted: { label: 'Adopted', tone: 'success' },
  closed: { label: 'Closed', tone: 'neutral' },
  // Appointments
  requested: { label: 'Requested', tone: 'warning' },
  confirmed: { label: 'Confirmed', tone: 'success' },
  cancelled_by_owner: { label: 'Cancelled by owner', tone: 'neutral' },
  cancelled_by_clinic: { label: 'Cancelled by clinic', tone: 'neutral' },
  completed: { label: 'Completed', tone: 'success' },
  no_show: { label: 'No-show', tone: 'danger' },
  // Emergency requests
  matching: { label: 'Matching', tone: 'warning' },
  matched: { label: 'Matched', tone: 'warning' },
  clinic_selected: { label: 'Clinic selected', tone: 'warning' },
  accepted: { label: 'Accepted', tone: 'success' },
  en_route: { label: 'En route', tone: 'warning' },
  arrived: { label: 'Arrived', tone: 'warning' },
  // Adoption applications
  under_review: { label: 'Under review', tone: 'warning' },
  withdrawn: { label: 'Withdrawn', tone: 'neutral' },
  // System reports
  generating: { label: 'Generating', tone: 'warning' },
  failed: { label: 'Failed', tone: 'danger' },
  // Clinics / users
  temporarily_closed: { label: 'Temporarily closed', tone: 'warning' },
  deactivated: { label: 'Deactivated', tone: 'neutral' },
};

export function StatusBadge({ status }) {
  const normalized = typeof status === 'string' ? status.toLowerCase().trim() : '';
  const config = STATUS_CONFIG[normalized] || { label: status || 'Unknown', tone: 'neutral' };

  return (
    <span className={`status-badge status-badge--${config.tone}`}>
      <span className="status-badge__dot" aria-hidden="true" />
      {config.label}
    </span>
  );
}
