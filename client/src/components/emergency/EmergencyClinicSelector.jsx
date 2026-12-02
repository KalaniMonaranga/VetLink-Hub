import { Link } from 'react-router-dom';
import { formatDistanceKm } from '../../utils/distanceUtils';

export function EmergencyClinicSelector({ clinics, selectedClinicId, onSelectClinic }) {
  return (
    <ul className="emergency-clinic-selector">
      {clinics.map((clinic) => {
        const isSelected = clinic.clinicId === selectedClinicId;
        return (
          <li
            key={clinic.clinicId}
            className={`emergency-clinic-selector__item${isSelected ? ' emergency-clinic-selector__item--selected' : ''}`}
          >
            <button
              type="button"
              className="emergency-clinic-selector__select"
              onClick={() => onSelectClinic(clinic.clinicId)}
            >
              <span className="emergency-clinic-selector__name">{clinic.name}</span>
              {formatDistanceKm(clinic.distanceKm) && (
                <span className="emergency-clinic-selector__distance">
                  {formatDistanceKm(clinic.distanceKm)}
                </span>
              )}
              <span className="emergency-clinic-selector__tags">
                {clinic.emergencyAvailable && <span>Emergency available</span>}
                <span>{clinic.isOpenNow ? 'Open' : 'Closed'}</span>
                <span>Capacity: {clinic.capacityStatus || 'Not provided'}</span>
              </span>
            </button>

            <Link to={`/owner/clinics/${clinic.clinicId}`} className="btn btn--secondary">
              View Clinic Details
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
