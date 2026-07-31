import { MedicalRecordCard } from './MedicalRecordCard';
import { EmptyState } from '../common/EmptyState';

export function MedicalRecordTimeline({ records, petId, canCreateRecord }) {
  if (!records || records.length === 0) {
    return (
      <EmptyState
        title="No medical records yet"
        message="Authorized clinical records for this patient will appear here."
        actionLabel={canCreateRecord ? 'Add Medical Record' : undefined}
        actionTo={canCreateRecord ? `/veterinarian/patients/${petId}/medical-records/new` : undefined}
      />
    );
  }

  const newestFirst = [...records].sort((a, b) => new Date(b.visitDate) - new Date(a.visitDate));

  return (
    <ol className="medical-record-timeline">
      {newestFirst.map((record) => (
        <li key={record.recordId}>
          <MedicalRecordCard record={record} />
        </li>
      ))}
    </ol>
  );
}
