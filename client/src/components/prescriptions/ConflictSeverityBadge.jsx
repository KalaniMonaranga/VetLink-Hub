import { CONFLICT_SEVERITY_LABELS } from '../../config/prescriptionConstants';

const SEVERITY_TONE = {
  information: 'neutral',
  warning: 'warning',
  critical: 'danger',
};

export function ConflictSeverityBadge({ severity }) {
  const normalized = typeof severity === 'string' ? severity.toLowerCase().trim() : '';
  const label = CONFLICT_SEVERITY_LABELS[normalized] || severity || 'Unknown';
  const tone = SEVERITY_TONE[normalized] || 'neutral';

  return (
    <span className={`conflict-severity conflict-severity--${tone}`}>
      <span className="conflict-severity__dot" aria-hidden="true" />
      {label}
    </span>
  );
}
