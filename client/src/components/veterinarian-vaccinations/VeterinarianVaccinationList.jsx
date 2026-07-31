import { VeterinarianVaccinationCard } from './VeterinarianVaccinationCard';
import { EmptyState } from '../common/EmptyState';

export function VeterinarianVaccinationList({
  vaccinations,
  petId,
  canRecordVaccination,
  isApprovedVeterinarian,
  currentVeterinarianUserId,
  onVerify,
  verifyingId,
}) {
  if (!vaccinations || vaccinations.length === 0) {
    return (
      <EmptyState
        title="No vaccination records yet"
        message="Authorized vaccination records for this patient will appear here."
        actionLabel={canRecordVaccination ? 'Record Vaccination' : undefined}
        actionTo={canRecordVaccination ? `/veterinarian/patients/${petId}/vaccinations/new` : undefined}
      />
    );
  }

  const newestFirst = [...vaccinations].sort(
    (a, b) => new Date(b.administeredDate) - new Date(a.administeredDate)
  );

  return (
    <ul className="veterinarian-vaccination-list">
      {newestFirst.map((vaccination) => {
        const isOwnerReported = vaccination.source === 'owner_reported';
        const isCreator =
          currentVeterinarianUserId &&
          vaccination.veterinarian &&
          String(vaccination.veterinarian) === String(currentVeterinarianUserId);
        const canVerify =
          isApprovedVeterinarian && isOwnerReported && vaccination.verificationStatus === 'unverified';
        const canEdit =
          isApprovedVeterinarian && vaccination.source === 'veterinarian_recorded' && isCreator;

        return (
          <li key={vaccination.vaccinationId}>
            <VeterinarianVaccinationCard
              vaccination={vaccination}
              petId={petId}
              canVerify={canVerify}
              canEdit={canEdit}
              onVerify={onVerify}
              isVerifying={verifyingId === vaccination.vaccinationId}
            />
          </li>
        );
      })}
    </ul>
  );
}
