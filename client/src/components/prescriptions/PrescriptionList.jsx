import { PrescriptionCard } from './PrescriptionCard';
import { EmptyState } from '../common/EmptyState';

export function PrescriptionList({ prescriptions, petId, canCreatePrescription }) {
  if (!prescriptions || prescriptions.length === 0) {
    return (
      <EmptyState
        title="No prescriptions yet"
        message="Authorized prescriptions for this patient will appear here."
        actionLabel={canCreatePrescription ? 'Create Prescription' : undefined}
        actionTo={canCreatePrescription ? `/veterinarian/patients/${petId}/prescriptions/new` : undefined}
      />
    );
  }

  const newestFirst = [...prescriptions].sort(
    (a, b) => new Date(b.prescribedDate) - new Date(a.prescribedDate)
  );

  return (
    <ul className="prescription-list">
      {newestFirst.map((prescription) => (
        <li key={prescription.prescriptionId}>
          <PrescriptionCard prescription={prescription} />
        </li>
      ))}
    </ul>
  );
}
