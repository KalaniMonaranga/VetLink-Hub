import { ClinicMatchScore } from './ClinicMatchScore';

export function EmergencyClinicCard({ match, rank, isSelected, onSelect, isSelecting }) {
  return (
    <li className="emergency-clinic-card">
      <article aria-labelledby={`${match.clinicId}-name`}>
        <div className="emergency-clinic-card__rank" aria-hidden="true">
          #{rank}
        </div>

        <div className="emergency-clinic-card__header">
          <span id={`${match.clinicId}-name`} className="emergency-clinic-card__name">
            {match.name}
          </span>
          <span className="emergency-clinic-card__id">{match.clinicId}</span>
        </div>

        <dl className="emergency-clinic-card__meta">
          {typeof match.distanceKm === 'number' && (
            <div>
              <dt>Distance</dt>
              <dd>{match.distanceKm} km</dd>
            </div>
          )}
        </dl>

        <ClinicMatchScore totalScore={match.totalScore} reasons={match.reasons} />

        <div className="emergency-clinic-card__actions">
          <button
            type="button"
            className={`btn ${isSelected ? 'btn--primary' : 'btn--secondary'}`}
            onClick={() => onSelect(match.clinicId)}
            disabled={isSelecting}
          >
            {isSelected ? 'Selected' : isSelecting ? 'Selecting...' : 'Select This Clinic'}
          </button>
        </div>
      </article>
    </li>
  );
}
