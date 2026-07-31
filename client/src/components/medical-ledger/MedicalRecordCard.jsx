import { Link } from 'react-router-dom';
import { StatusBadge } from '../common/StatusBadge';
import { RECORD_TYPE_LABELS, DIAGNOSIS_STATUS_LABELS } from '../../config/medicalRecordConstants';

function formatDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString();
}

export function MedicalRecordCard({ record }) {
  const visitDate = formatDate(record.visitDate);
  const vetName = [record.veterinarianSnapshot?.firstName, record.veterinarianSnapshot?.lastName]
    .filter(Boolean)
    .join(' ');

  return (
    <article className="medical-record-card" aria-labelledby={`record-${record.recordId}-heading`}>
      <header className="medical-record-card__header">
        <h4 id={`record-${record.recordId}-heading`}>
          {RECORD_TYPE_LABELS[record.recordType] || record.recordType}
        </h4>
        <StatusBadge status={record.status} />
      </header>

      <dl className="medical-record-card__meta">
        <div>
          <dt>Record ID</dt>
          <dd>{record.recordId}</dd>
        </div>
        <div>
          <dt>Visit date</dt>
          <dd>{visitDate || 'Unknown'}</dd>
        </div>
        {vetName && (
          <div>
            <dt>Veterinarian</dt>
            <dd>{vetName}</dd>
          </div>
        )}
        {record.veterinarianSnapshot?.clinicName && (
          <div>
            <dt>Clinic</dt>
            <dd>{record.veterinarianSnapshot.clinicName}</dd>
          </div>
        )}
      </dl>

      {record.chiefComplaint && (
        <p className="medical-record-card__complaint">
          <strong>Chief complaint:</strong> {record.chiefComplaint}
        </p>
      )}

      {Array.isArray(record.diagnoses) && record.diagnoses.length > 0 && (
        <ul className="medical-record-card__diagnoses">
          {record.diagnoses.map((diagnosis, index) => (
            <li key={`${record.recordId}-diagnosis-${index}`}>
              {diagnosis.name}
              {diagnosis.status && (
                <span className="medical-record-card__diagnosis-status">
                  {' '}
                  ({DIAGNOSIS_STATUS_LABELS[diagnosis.status] || diagnosis.status})
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      <Link to={`/veterinarian/medical-records/${record.recordId}`} className="btn btn--secondary">
        View details
      </Link>
    </article>
  );
}
