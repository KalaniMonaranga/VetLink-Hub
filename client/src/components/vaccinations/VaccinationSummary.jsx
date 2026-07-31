function formatDate(value) {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleDateString();
}

export function VaccinationSummary({ vaccinations }) {
  const total = vaccinations.length;
  const verifiedCount = vaccinations.filter((v) => v.verificationStatus === 'verified').length;
  const unverifiedCount = vaccinations.filter((v) => v.verificationStatus === 'unverified').length;

  const now = Date.now();
  const withNextDue = vaccinations.filter((v) => v.nextDueDate && !Number.isNaN(new Date(v.nextDueDate).getTime()));
  const overdueCount = withNextDue.filter((v) => new Date(v.nextDueDate).getTime() < now).length;
  const upcomingCount = withNextDue.length - overdueCount;

  const latestAdministered = vaccinations
    .map((v) => v.administeredDate)
    .filter((date) => date && !Number.isNaN(new Date(date).getTime()))
    .sort((a, b) => new Date(b) - new Date(a))[0];

  const nextDue = withNextDue
    .map((v) => v.nextDueDate)
    .sort((a, b) => new Date(a) - new Date(b))[0];

  return (
    <section className="vaccination-summary" aria-labelledby="vaccination-summary-heading">
      <h3 id="vaccination-summary-heading">Vaccination Summary</h3>
      <dl className="pet-identity-grid">
        <div>
          <dt>Total records</dt>
          <dd>{total}</dd>
        </div>
        <div>
          <dt>Verified</dt>
          <dd>{verifiedCount}</dd>
        </div>
        <div>
          <dt>Unverified</dt>
          <dd>{unverifiedCount}</dd>
        </div>
        <div>
          <dt>Upcoming</dt>
          <dd>{upcomingCount}</dd>
        </div>
        <div>
          <dt>Overdue</dt>
          <dd>{overdueCount}</dd>
        </div>
        <div>
          <dt>Latest administered date</dt>
          <dd>{formatDate(latestAdministered) || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Next due date</dt>
          <dd>{formatDate(nextDue) || 'No next dose recorded'}</dd>
        </div>
      </dl>
    </section>
  );
}
