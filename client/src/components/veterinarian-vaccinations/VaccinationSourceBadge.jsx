const SOURCE_CONFIG = {
  veterinarian_recorded: { label: 'Veterinarian-recorded', tone: 'success' },
  owner_reported: { label: 'Owner-reported', tone: 'warning' },
  imported_history: { label: 'Imported history', tone: 'neutral' },
};

export function VaccinationSourceBadge({ source }) {
  const config = SOURCE_CONFIG[source] || { label: source || 'Unknown', tone: 'neutral' };

  return (
    <span className={`vaccination-source-badge vaccination-source-badge--${config.tone}`}>
      {config.label}
    </span>
  );
}
