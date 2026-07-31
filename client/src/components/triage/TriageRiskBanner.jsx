const RISK_LABELS = {
  low: 'Low urgency',
  moderate: 'Moderate urgency',
  high: 'High urgency',
  critical: 'Critical urgency',
};

const STATUS_LABELS = {
  insufficient_information: 'More information needed',
};

export function TriageRiskBanner({ riskLevel, assessmentStatus }) {
  const label =
    assessmentStatus === 'insufficient_information'
      ? STATUS_LABELS.insufficient_information
      : RISK_LABELS[riskLevel] || 'Unknown urgency';

  return (
    <div className={`triage-risk-banner triage-risk-banner--${riskLevel}`} role="status">
      <span className="triage-risk-banner__dot" aria-hidden="true" />
      <span className="triage-risk-banner__label">{label}</span>
    </div>
  );
}
