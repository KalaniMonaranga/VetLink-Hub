import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { medicalRecordService } from '../../services/medicalRecordService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { MedicalRecordForm } from '../../components/medical-ledger/MedicalRecordForm';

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

export function CreateMedicalRecordPage() {
  const { petId } = useParams();
  const navigate = useNavigate();

  const [patient, setPatient] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadPatient = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const records = await medicalRecordService.getPetMedicalRecords(petId);
      const latest = Array.isArray(records) && records.length > 0 ? records[0] : null;
      setPatient(latest?.petSnapshot || { petId });
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPatient();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [petId]);

  const handleSubmit = async (payload) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const record = await medicalRecordService.createMedicalRecord(petId, payload);
      navigate(`/veterinarian/patients/${petId}`, {
        state: { medicalRecordCreated: true, recordId: record.recordId },
      });
    } catch (error) {
      setSubmitError(friendlyErrorFor(error));
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading patient information..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadPatient}
      />
    );
  }

  return (
    <div className="create-medical-record-page">
      <div className="veterinarian-dashboard__header">
        <div>
          <h2>Add Medical Record</h2>
          <p>
            {patient?.name ? `${patient.name} — ` : ''}
            Pet ID: {patient?.petId || petId}
          </p>
        </div>
      </div>

      <MedicalRecordForm
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        error={submitError}
        submitLabel="Create Medical Record"
        onCancel={() => navigate(`/veterinarian/patients/${petId}`)}
      />

      <Link to={`/veterinarian/patients/${petId}`} className="medical-record-form__back-link">
        Back to patient ledger
      </Link>
    </div>
  );
}
