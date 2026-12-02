import { NearbyClinicCard } from './NearbyClinicCard';

export function NearbyClinicList({ clinics, selectedClinicId, onSelectClinic }) {
  return (
    <ul className="nearby-clinic-list">
      {clinics.map((clinic) => (
        <NearbyClinicCard
          key={clinic.clinicId}
          clinic={clinic}
          isSelected={clinic.clinicId === selectedClinicId}
          onSelect={onSelectClinic}
        />
      ))}
    </ul>
  );
}
