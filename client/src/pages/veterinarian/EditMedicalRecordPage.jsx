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

export function EditMedicalRecordPage() {
  const { medicalRecordId } = useParams();
  const navigate = useNavigate();

  const [record, setRecord] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  const handleSubmit = async (payload) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const updated = await medicalRecordService.updateMedicalRecord(medicalRecordId, payload);
      navigate(`/veterinarian/medical-records/${updated.recordId}`);
    } catch (error) {
      setSubmitError(friendlyErrorFor(error));
      setIsSubmitting(false);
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

  if (record.status !== 'draft') {
    return (
      <ErrorMessage message="Only draft medical records can be edited. This record has already been signed." />
    );
  }

  return (
    <div className="create-medical-record-page">
      <div className="veterinarian-dashboard__header">
        <div>
          <h2>Edit Medical Record</h2>
          <p>
            {record.petSnapshot?.name ? `${record.petSnapshot.name} — ` : ''}
            Record ID: {record.recordId}
          </p>
        </div>
      </div>

      <MedicalRecordForm
        initialValues={record}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        error={submitError}
        submitLabel="Save Changes"
        onCancel={() => navigate(`/veterinarian/medical-records/${record.recordId}`)}
      />

      <Link to={`/veterinarian/medical-records/${record.recordId}`} className="medical-record-form__back-link">
        Back to medical record
      </Link>
    </div>
  );
}
