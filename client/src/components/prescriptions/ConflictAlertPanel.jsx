import { ConflictAlertList } from './ConflictAlertList';
import { CONFLICT_DISCLAIMER } from '../../config/prescriptionConstants';

export function ConflictAlertPanel({ summary, alerts, disclaimer }) {
  const hasCritical = summary?.hasCriticalConflict;

  return (
    <section
      className={`conflict-alert-panel${hasCritical ? ' conflict-alert-panel--critical' : ''}`}
      aria-labelledby="conflict-alert-panel-heading"
    >
      <header className="conflict-alert-panel__header">
        <h3 id="conflict-alert-panel-heading">Rule-based medical conflict detection</h3>
        {summary && (
          <p className="conflict-alert-panel__summary">
            {summary.totalAlerts} conflict{summary.totalAlerts === 1 ? '' : 's'} found
            {summary.highestSeverity && summary.highestSeverity !== 'none'
              ? ` — highest severity: ${summary.highestSeverity}`
              : ''}
          </p>
        )}
      </header>

      <p className="conflict-warning-notice">{disclaimer || CONFLICT_DISCLAIMER}</p>

      <ConflictAlertList alerts={alerts} />
    </section>
  );
}
