import { Link } from 'react-router-dom';
import { EmptyState } from '../common/EmptyState';

export function ClinicAssociationSummary({ clinics }) {
  if (clinics.length === 0) {
    return (
      <EmptyState
        title="No clinic association"
        message="Your clinic associations will appear here when they are available."
      />
    );
  }

  return (
    <ul className="clinic-association-summary">
      {clinics.map((clinic) => (
        <li key={clinic.clinicId} className="clinic-association-summary__item">
          <article aria-labelledby={`${clinic.clinicId}-name`}>
            <div className="clinic-association-summary__header">
              <span id={`${clinic.clinicId}-name`} className="clinic-association-summary__name">
                {clinic.name}
              </span>
              <span className="clinic-association-summary__id">{clinic.clinicId}</span>
            </div>
            <dl className="clinic-association-summary__meta">
              <div>
                <dt>Operational status</dt>
                <dd>{clinic.operationalStatus || 'Not provided'}</dd>
              </div>
              <div>
                <dt>Verification status</dt>
                <dd>{clinic.verificationStatus || 'Not provided'}</dd>
              </div>
            </dl>
            <Link to={`/veterinarian/clinics/${clinic.clinicId}/edit`} className="clinic-association-summary__edit-link">
              Edit clinic details
            </Link>
          </article>
        </li>
      ))}
    </ul>
  );
}
