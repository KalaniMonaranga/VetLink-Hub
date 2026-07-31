import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { medicalRecordService } from '../../services/medicalRecordService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { StatusBadge } from '../../components/common/StatusBadge';
import { RECORD_TYPE_LABELS, DIAGNOSIS_STATUS_LABELS } from '../../config/medicalRecordConstants';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Please review the medical-record information.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to access this patient or medical record.',
    404: 'Patient or medical record information was not found.',
    409: 'This medical record conflicts with an existing record or current record state.',
    422: 'The medical-record information could not be processed.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to process medical-record information right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

function formatDateTime(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString();
}

function formatDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString();
}

export function MedicalRecordDetailsPage() {
  const { medicalRecordId } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [record, setRecord] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [signError, setSignError] = useState(null);
  const [isSigning, setIsSigning] = useState(false);

  const loadRecord = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await medicalRecordService.getMedicalRecord(medicalRecordId);
      setRecord(result);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRecord();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [medicalRecordId]);

  const handleSign = async () => {
    setIsSigning(true);
    setSignError(null);
    try {
      const signed = await medicalRecordService.signMedicalRecord(medicalRecordId);
      setRecord(signed);
    } catch (error) {
      setSignError(friendlyErrorFor(error));
    } finally {
      setIsSigning(false);
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading medical record..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadRecord}
      />
    );
  }

  if (!record) {
    return null;
  }

  const isAuthor = user?.id && record.veterinarian && String(record.veterinarian) === String(user.id);
  const isDraft = record.status === 'draft';
  const vetName = [record.veterinarianSnapshot?.firstName, record.veterinarianSnapshot?.lastName]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="medical-record-details-page">
      <div className="veterinarian-dashboard__header">
        <div>
          <h2>Medical Record</h2>
          <p>Record ID: {record.recordId}</p>
        </div>
        <StatusBadge status={record.status} />
      </div>

      {location.state?.medicalRecordCreated && (
        <p className="form-success" role="status">
          Medical record created successfully.
        </p>
      )}

      <section aria-labelledby="record-patient-heading">
        <h3 id="record-patient-heading">Patient</h3>
        <dl className="medical-record-details-grid">
          <div>
            <dt>Name</dt>
            <dd>{record.petSnapshot?.name || 'Unknown'}</dd>
          </div>
          <div>
            <dt>Pet ID</dt>
            <dd>{record.petSnapshot?.petId}</dd>
          </div>
          {record.petSnapshot?.species && (
            <div>
              <dt>Species</dt>
              <dd>{record.petSnapshot.species}</dd>
            </div>
          )}
          {record.petSnapshot?.breed && (
            <div>
              <dt>Breed</dt>
              <dd>{record.petSnapshot.breed}</dd>
            </div>
          )}
        </dl>
      </section>

      <section aria-labelledby="record-visit-heading">
        <h3 id="record-visit-heading">Visit Information</h3>
        <dl className="medical-record-details-grid">
          <div>
            <dt>Record type</dt>
            <dd>{RECORD_TYPE_LABELS[record.recordType] || record.recordType}</dd>
          </div>
          <div>
            <dt>Visit date</dt>
            <dd>{formatDateTime(record.visitDate) || 'Unknown'}</dd>
          </div>
          {record.chiefComplaint && (
            <div>
              <dt>Chief complaint</dt>
              <dd>{record.chiefComplaint}</dd>
            </div>
          )}
        </dl>
      </section>

      {Array.isArray(record.symptoms) && record.symptoms.length > 0 && (
        <section aria-labelledby="record-symptoms-heading">
          <h3 id="record-symptoms-heading">Symptoms</h3>
          <ul>
            {record.symptoms.map((symptom) => (
              <li key={symptom}>{symptom}</li>
            ))}
          </ul>
        </section>
      )}

      {Array.isArray(record.examinationFindings) && record.examinationFindings.length > 0 && (
        <section aria-labelledby="record-findings-heading">
          <h3 id="record-findings-heading">Examination Findings</h3>
          <ul>
            {record.examinationFindings.map((finding) => (
              <li key={finding}>{finding}</li>
            ))}
          </ul>
        </section>
      )}

      {record.vitals && Object.values(record.vitals).some((v) => v !== undefined && v !== null) && (
        <section aria-labelledby="record-vitals-heading">
          <h3 id="record-vitals-heading">Vital Signs</h3>
          <dl className="medical-record-details-grid">
            {record.vitals.temperatureC !== undefined && record.vitals.temperatureC !== null && (
              <div>
                <dt>Temperature</dt>
                <dd>{record.vitals.temperatureC} &deg;C</dd>
              </div>
            )}
            {record.vitals.heartRateBpm !== undefined && record.vitals.heartRateBpm !== null && (
              <div>
                <dt>Heart rate</dt>
                <dd>{record.vitals.heartRateBpm} bpm</dd>
              </div>
            )}
            {record.vitals.respiratoryRateBpm !== undefined && record.vitals.respiratoryRateBpm !== null && (
              <div>
                <dt>Respiratory rate</dt>
                <dd>{record.vitals.respiratoryRateBpm} breaths/min</dd>
              </div>
            )}
            {record.vitals.weightKg !== undefined && record.vitals.weightKg !== null && (
              <div>
                <dt>Weight</dt>
                <dd>{record.vitals.weightKg} kg</dd>
              </div>
            )}
          </dl>
        </section>
      )}

      {Array.isArray(record.diagnoses) && record.diagnoses.length > 0 && (
        <section aria-labelledby="record-diagnoses-heading">
          <h3 id="record-diagnoses-heading">Diagnoses</h3>
          <ul>
            {record.diagnoses.map((diagnosis, index) => (
              <li key={`${diagnosis.name}-${index}`}>
                {diagnosis.name} ({DIAGNOSIS_STATUS_LABELS[diagnosis.status] || diagnosis.status})
                {diagnosis.notes && ` — ${diagnosis.notes}`}
              </li>
            ))}
          </ul>
        </section>
      )}

      {Array.isArray(record.treatments) && record.treatments.length > 0 && (
        <section aria-labelledby="record-treatments-heading">
          <h3 id="record-treatments-heading">Treatments</h3>
          <ul>
            {record.treatments.map((treatment, index) => (
              <li key={`${treatment.name}-${index}`}>
                {treatment.name}
                {treatment.details && ` — ${treatment.details}`}
              </li>
            ))}
          </ul>
        </section>
      )}

      {Array.isArray(record.allergiesObserved) && record.allergiesObserved.length > 0 && (
        <section aria-labelledby="record-allergies-heading">
          <h3 id="record-allergies-heading">Allergies Observed</h3>
          <ul>
            {record.allergiesObserved.map((allergy) => (
              <li key={allergy}>{allergy}</li>
            ))}
          </ul>
        </section>
      )}

      {(record.clinicalNotes || record.followUpInstructions || record.nextReviewDate) && (
        <section aria-labelledby="record-notes-heading">
          <h3 id="record-notes-heading">Clinical Notes and Follow-up</h3>
          {record.clinicalNotes && <p>{record.clinicalNotes}</p>}
          <dl className="medical-record-details-grid">
            {record.followUpInstructions && (
              <div>
                <dt>Follow-up instructions</dt>
                <dd>{record.followUpInstructions}</dd>
              </div>
            )}
            {record.nextReviewDate && (
              <div>
                <dt>Next review date</dt>
                <dd>{formatDate(record.nextReviewDate)}</dd>
              </div>
            )}
          </dl>
        </section>
      )}

      <section aria-labelledby="record-authorship-heading">
        <h3 id="record-authorship-heading">Veterinarian and Verification</h3>
        <dl className="medical-record-details-grid">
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
          <div>
            <dt>Status</dt>
            <dd>
              <StatusBadge status={record.status} />
            </dd>
          </div>
          {record.signedAt && (
            <div>
              <dt>Signed at</dt>
              <dd>{formatDateTime(record.signedAt)}</dd>
            </div>
          )}
          {record.createdAt && (
            <div>
              <dt>Created</dt>
              <dd>{formatDateTime(record.createdAt)}</dd>
            </div>
          )}
          {record.updatedAt && (
            <div>
              <dt>Last updated</dt>
              <dd>{formatDateTime(record.updatedAt)}</dd>
            </div>
          )}
        </dl>
      </section>

      {signError && (
        <ErrorMessage
          message={signError.message}
          details={signError.details}
          requestId={signError.requestId}
        />
      )}

      {isAuthor && isDraft && (
        <div className="medical-record-form__actions">
          <Link
            to={`/veterinarian/medical-records/${record.recordId}/edit`}
            className="btn btn--secondary"
          >
            Edit Medical Record
          </Link>
          <button type="button" className="btn btn--primary" onClick={handleSign} disabled={isSigning}>
            {isSigning ? 'Signing...' : 'Sign Medical Record'}
          </button>
        </div>
      )}

      {record.petSnapshot?.petId && (
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => navigate(`/veterinarian/patients/${record.petSnapshot.petId}`)}
        >
          Back to patient ledger
        </button>
      )}
    </div>
  );
}
