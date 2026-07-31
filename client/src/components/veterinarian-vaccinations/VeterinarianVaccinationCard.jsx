import { Link } from 'react-router-dom';
import { VaccinationVerificationBadge } from './VaccinationVerificationBadge';
import { VaccinationSourceBadge } from './VaccinationSourceBadge';

function formatDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString();
}

export function VeterinarianVaccinationCard({
  vaccination,
  petId,
  canVerify,
  canEdit,
  onVerify,
  isVerifying,
}) {
  const administeredDate = formatDate(vaccination.administeredDate);
  const nextDueDate = formatDate(vaccination.nextDueDate);
  const isOwnerReported = vaccination.source === 'owner_reported';

  return (
    <article
      className="veterinarian-vaccination-card"
      aria-labelledby={`${vaccination.vaccinationId}-vet-name`}
    >
      <header className="veterinarian-vaccination-card__header">
        <h4 id={`${vaccination.vaccinationId}-vet-name`}>{vaccination.vaccineName || 'Not provided'}</h4>
        <div className="veterinarian-vaccination-card__badges">
          <VaccinationSourceBadge source={vaccination.source} />
          <VaccinationVerificationBadge verificationStatus={vaccination.verificationStatus} />
        </div>
      </header>

      <dl className="veterinarian-vaccination-card__meta">
        <div>
          <dt>Record ID</dt>
          <dd>{vaccination.vaccinationId}</dd>
        </div>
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
        {vaccination.clinicName && (
          <div>
            <dt>Clinic</dt>
            <dd>{vaccination.clinicName}</dd>
          </div>
        )}
        {vaccination.administrationRoute && (
          <div>
            <dt>Administration route</dt>
            <dd>{vaccination.administrationRoute}</dd>
          </div>
        )}
      </dl>

      {vaccination.notes && <p className="veterinarian-vaccination-card__notes">{vaccination.notes}</p>}

      {isOwnerReported && (
        <p className="owner-reported-notice">
          This vaccination information was reported by the pet owner and has not necessarily been
          verified by a veterinarian.
        </p>
      )}

      {(canVerify || canEdit) && (
        <div className="veterinarian-vaccination-card__actions">
          {canEdit && (
            <Link
              to={`/veterinarian/vaccinations/${vaccination.vaccinationId}/edit`}
              state={{ vaccination, petId }}
              className="btn btn--secondary"
            >
              Edit
            </Link>
          )}
          {canVerify && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => onVerify(vaccination.vaccinationId)}
              disabled={isVerifying}
            >
              {isVerifying ? 'Verifying...' : 'Verify'}
            </button>
          )}
        </div>
      )}
    </article>
  );
}
