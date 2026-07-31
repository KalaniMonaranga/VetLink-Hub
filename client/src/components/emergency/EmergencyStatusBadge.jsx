import { formatEmergencyStatusLabel } from '../../utils/emergencyLabels';

const STATUS_TONE = {
  pending: 'warning',
  matching: 'warning',
  matched: 'warning',
  clinic_selected: 'warning',
  accepted: 'success',
  en_route: 'success',
  arrived: 'success',
  completed: 'success',
  rejected: 'danger',
  cancelled: 'neutral',
};

export function EmergencyStatusBadge({ status }) {
  const tone = STATUS_TONE[status] || 'neutral';

  return <span className={`emergency-status emergency-status--${tone}`}>{formatEmergencyStatusLabel(status)}</span>;
}
