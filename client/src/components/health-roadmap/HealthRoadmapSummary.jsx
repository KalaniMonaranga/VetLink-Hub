const WEIGHT_TREND_LABELS = {
  increasing: 'Increasing',
  decreasing: 'Decreasing',
  stable: 'Stable',
  insufficient_data: 'Not enough data yet',
};

export function HealthRoadmapSummary({ vaccinationStatus, weightHistory }) {
  return (
    <section className="roadmap-summary" aria-labelledby="roadmap-summary-heading">
      <h3 id="roadmap-summary-heading">Health Overview</h3>
      <dl className="pet-identity-grid">
        <div>
          <dt>Total vaccination records</dt>
          <dd>{vaccinationStatus?.totalRecorded ?? 'Not provided'}</dd>
        </div>
        <div>
          <dt>Verified vaccinations</dt>
          <dd>{vaccinationStatus?.verifiedCount ?? 'Not provided'}</dd>
        </div>
        <div>
          <dt>Unverified vaccinations</dt>
          <dd>{vaccinationStatus?.unverifiedCount ?? 'Not provided'}</dd>
        </div>
        <div>
          <dt>Weight trend</dt>
          <dd>{WEIGHT_TREND_LABELS[weightHistory?.trend] || 'Not provided'}</dd>
        </div>
      </dl>
    </section>
  );
}
