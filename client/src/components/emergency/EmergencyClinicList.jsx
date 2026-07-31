import { EmergencyClinicCard } from './EmergencyClinicCard';

export function EmergencyClinicList({ matches, selectedClinicId, onSelect, selectingClinicId }) {
  return (
    <ul className="emergency-clinic-list">
      {matches.map((match, index) => (
        <EmergencyClinicCard
          key={match.clinicId}
          match={match}
          rank={index + 1}
          isSelected={selectedClinicId === match.clinicId}
          isSelecting={selectingClinicId === match.clinicId}
          onSelect={onSelect}
        />
      ))}
    </ul>
  );
}
