import { Link } from 'react-router-dom';
import { formatDistanceKm } from '../../utils/distanceUtils';

export function NearbyClinicCard({ clinic, isSelected, onSelect }) {
  return (
    <li className={`nearby-clinic-card${isSelected ? ' nearby-clinic-card--selected' : ''}`}>
      <article aria-labelledby={`${clinic.clinicId}-name`}>
        <button
          type="button"
          className="nearby-clinic-card__select"
          onClick={() => onSelect(clinic.clinicId)}
        >
          <div className="nearby-clinic-card__header">
            <span id={`${clinic.clinicId}-name`} className="nearby-clinic-card__name">
              {clinic.name}
            </span>
          </div>

          {(clinic.address?.city || clinic.address?.district) && (
            <p className="nearby-clinic-card__address">
              {[clinic.address?.city, clinic.address?.district].filter(Boolean).join(', ')}
            </p>
          )}

          {formatDistanceKm(clinic.distanceKm) && (
            <p className="nearby-clinic-card__distance">
              {formatDistanceKm(clinic.distanceKm)} <span>(Approximate direct distance)</span>
            </p>
          )}

          <dl className="nearby-clinic-card__meta">
            <div>
              <dt>Status</dt>
              <dd>{clinic.isOpenNow ? 'Open' : 'Closed'}</dd>
            </div>
            <div>
              <dt>Emergency</dt>
              <dd>{clinic.emergencyAvailable ? 'Available' : 'Not available'}</dd>
            </div>
            <div>
              <dt>24-Hour</dt>
              <dd>{clinic.is24Hours ? 'Yes' : 'No'}</dd>
            </div>
            <div>
              <dt>Capacity</dt>
              <dd>{clinic.capacityStatus || 'Not provided'}</dd>
            </div>
          </dl>

          {clinic.supportedSpecies?.length > 0 && (
            <p className="nearby-clinic-card__tags">Species: {clinic.supportedSpecies.join(', ')}</p>
          )}
          {clinic.services?.length > 0 && (
            <p className="nearby-clinic-card__tags">Services: {clinic.services.join(', ')}</p>
          )}
        </button>

        <Link to={`/owner/clinics/${clinic.clinicId}`} className="btn btn--secondary">
          View Clinic
        </Link>
      </article>
    </li>
  );
}
