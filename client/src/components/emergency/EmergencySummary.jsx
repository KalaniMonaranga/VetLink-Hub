import { isTerminalEmergencyStatus } from '../../utils/emergencyLabels';

export function EmergencySummary({ requests }) {
  const total = requests.length;
  const active = requests.filter((r) => !isTerminalEmergencyStatus(r.status)).length;
  const completed = requests.filter((r) => r.status === 'completed').length;
  const cancelled = requests.filter((r) => r.status === 'cancelled').length;

  return (
    <section className="appointment-summary" aria-labelledby="emergency-summary-heading">
      <h3 id="emergency-summary-heading">Emergency Request Summary</h3>
      <dl className="pet-identity-grid">
        <div>
          <dt>Total requests</dt>
          <dd>{total}</dd>
        </div>
        <div>
          <dt>Active</dt>
          <dd>{active}</dd>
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
