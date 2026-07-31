const VERIFICATION_LABELS = {
  verified: 'Verified',
  unverified: 'Unverified',
};

export function VaccinationStatusBadge({ verificationStatus }) {
  const normalized = typeof verificationStatus === 'string' ? verificationStatus : '';
  const label = VERIFICATION_LABELS[normalized] || 'Unknown';
  const tone = normalized === 'verified' ? 'verified' : 'unverified';

  return <span className={`vaccination-status vaccination-status--${tone}`}>{label}</span>;
}
