import { ConflictSeverityBadge } from './ConflictSeverityBadge';
import { formatConflictType } from '../../config/prescriptionConstants';

export function ConflictAlertCard({ alert }) {
  return (
    <article className="conflict-alert-card" aria-labelledby={`conflict-${alert.conflictAlertId || alert.title}-heading`}>
      <header className="conflict-alert-card__header">
        <h4 id={`conflict-${alert.conflictAlertId || alert.title}-heading`}>{alert.title}</h4>
        <ConflictSeverityBadge severity={alert.severity} />
      </header>

      <dl className="conflict-alert-card__meta">
        <div>
          <dt>Type</dt>
          <dd>{formatConflictType(alert.conflictType)}</dd>
        </div>
        {alert.conflictAlertId && (
          <div>
            <dt>Alert ID</dt>
            <dd>{alert.conflictAlertId}</dd>
          </div>
        )}
        {alert.proposedMedication && (
          <div>
            <dt>Medication</dt>
            <dd>{alert.proposedMedication}</dd>
          </div>
        )}
        {alert.existingMedication && (
          <div>
            <dt>Conflicting with</dt>
            <dd>{alert.existingMedication}</dd>
          </div>
        )}
      </dl>

      {alert.description && <p className="conflict-alert-card__description">{alert.description}</p>}

      {alert.status && (
        <p className="conflict-alert-card__status">
          Status: <strong>{alert.status}</strong>
          {alert.acknowledgementNote && (
            <>
              {' '}
              &mdash; acknowledged: &ldquo;{alert.acknowledgementNote}&rdquo;
            </>
          )}
        </p>
      )}
    </article>
  );
}
