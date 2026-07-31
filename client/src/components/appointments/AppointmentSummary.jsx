const UPCOMING_STATUSES = ['requested', 'confirmed'];

export function AppointmentSummary({ appointments }) {
  const total = appointments.length;
  const upcoming = appointments.filter((a) => UPCOMING_STATUSES.includes(a.status)).length;
  const completed = appointments.filter((a) => a.status === 'completed').length;
  const cancelled = appointments.filter(
    (a) => a.status === 'cancelled_by_owner' || a.status === 'cancelled_by_clinic'
  ).length;

  return (
    <section className="appointment-summary" aria-labelledby="appointment-summary-heading">
      <h3 id="appointment-summary-heading">Appointment Summary</h3>
      <dl className="pet-identity-grid">
        <div>
          <dt>Total appointments</dt>
          <dd>{total}</dd>
        </div>
        <div>
          <dt>Upcoming</dt>
          <dd>{upcoming}</dd>
        </div>
        <div>
          <dt>Completed</dt>
          <dd>{completed}</dd>
        </div>
        <div>
          <dt>Cancelled</dt>
          <dd>{cancelled}</dd>
        </div>
      </dl>
    </section>
  );
}
