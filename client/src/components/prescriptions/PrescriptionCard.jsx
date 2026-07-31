import { Link } from 'react-router-dom';
import { PrescriptionStatusBadge } from './PrescriptionStatusBadge';

function formatDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString();
}

export function PrescriptionCard({ prescription }) {
  const prescribedDate = formatDate(prescription.prescribedDate);
  const vetName = [prescription.veterinarianSnapshot?.firstName, prescription.veterinarianSnapshot?.lastName]
    .filter(Boolean)
    .join(' ');
  const medicationCount = Array.isArray(prescription.items) ? prescription.items.length : 0;

  return (
    <article className="prescription-card" aria-labelledby={`prescription-${prescription.prescriptionId}-heading`}>
      <header className="prescription-card__header">
        <h4 id={`prescription-${prescription.prescriptionId}-heading`}>{prescription.prescriptionId}</h4>
        <PrescriptionStatusBadge status={prescription.status} />
      </header>

      <dl className="prescription-card__meta">
        <div>
          <dt>Prescribed date</dt>
          <dd>{prescribedDate || 'Unknown'}</dd>
        </div>
        <div>
          <dt>Medications</dt>
          <dd>{medicationCount}</dd>
        </div>
        {vetName && (
          <div>
            <dt>Veterinarian</dt>
            <dd>{vetName}</dd>
          </div>
        )}
        {prescription.conflictCheck?.totalAlerts > 0 && (
          <div>
            <dt>Conflicts detected</dt>
            <dd>
              {prescription.conflictCheck.totalAlerts} (highest: {prescription.conflictCheck.highestSeverity})
            </dd>
          </div>
        )}
      </dl>

      {medicationCount > 0 && (
        <ul className="prescription-card__medications">
          {prescription.items.slice(0, 3).map((item, index) => (
            <li key={`${prescription.prescriptionId}-item-${index}`}>{item.medicationName}</li>
          ))}
          {medicationCount > 3 && <li>+{medicationCount - 3} more</li>}
        </ul>
      )}

      <Link to={`/veterinarian/prescriptions/${prescription.prescriptionId}`} className="btn btn--secondary">
        View details
      </Link>
    </article>
  );
}
