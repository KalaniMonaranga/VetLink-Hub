import { VaccinationStatusBadge } from './VaccinationStatusBadge';

const SOURCE_LABELS = {
  veterinarian_recorded: 'Recorded by veterinarian',
  owner_reported: 'Reported by owner',
  imported_history: 'Imported history',
};

function formatDate(value) {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleDateString();
}

export function VaccinationCard({ vaccination }) {
  const administeredDate = formatDate(vaccination.administeredDate);
  const nextDueDate = formatDate(vaccination.nextDueDate);

  return (
    <li className="vaccination-card">
      <article aria-labelledby={`${vaccination.vaccinationId}-name`}>
        <div className="vaccination-card__header">
          <span id={`${vaccination.vaccinationId}-name`} className="vaccination-card__name">
            {vaccination.vaccineName || 'Not provided'}
          </span>
          <VaccinationStatusBadge verificationStatus={vaccination.verificationStatus} />
        </div>

        <dl className="vaccination-card__meta">
          <div>
            <dt>Administered date</dt>
            <dd>{administeredDate || 'Not provided'}</dd>
          </div>
          <div>
            <dt>Next due date</dt>
            <dd>{nextDueDate || 'No next dose recorded'}</dd>
          </div>
          <div>
            <dt>Dose number</dt>
            <dd>{vaccination.doseNumber ?? 'Not provided'}</dd>
          </div>
          <div>
            <dt>Source</dt>
            <dd>{SOURCE_LABELS[vaccination.source] || 'Not provided'}</dd>
          </div>
          {vaccination.clinicName && (
            <div>
              <dt>Clinic</dt>
              <dd>{vaccination.clinicName}</dd>
            </div>
          )}
          {vaccination.manufacturer && (
            <div>
              <dt>Manufacturer</dt>
              <dd>{vaccination.manufacturer}</dd>
            </div>
          )}
          {vaccination.batchNumber && (
            <div>
              <dt>Batch number</dt>
              <dd>{vaccination.batchNumber}</dd>
            </div>
          )}
          {vaccination.vaccinationId && (
            <div>
              <dt>Record ID</dt>
              <dd className="vaccination-card__id">{vaccination.vaccinationId}</dd>
            </div>
          )}
        </dl>

        {vaccination.notes && <p className="vaccination-card__notes">{vaccination.notes}</p>}
      </article>
    </li>
  );
}
