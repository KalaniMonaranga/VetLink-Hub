import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { prescriptionService } from '../../services/prescriptionService';
import { medicalRecordService } from '../../services/medicalRecordService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { PrescriptionForm } from '../../components/prescriptions/PrescriptionForm';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Please review the prescription information.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to access this prescription or patient.',
    404: 'Prescription, patient or medical-record information was not found.',
    409: 'The prescription conflicts with an existing medication or prescription state.',
    422: 'The prescription information could not be processed.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to process the prescription right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

export function EditPrescriptionPage() {
  const { prescriptionId } = useParams();
  const navigate = useNavigate();

  const [prescription, setPrescription] = useState(null);
  const [medicalRecordOptions, setMedicalRecordOptions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadPrescription = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await prescriptionService.getPrescription(prescriptionId);
      setPrescription(result);
      if (result?.petSnapshot?.petId) {
        const records = await medicalRecordService.getPetMedicalRecords(result.petSnapshot.petId).catch(() => []);
        setMedicalRecordOptions(
          (Array.isArray(records) ? records : []).map((record) => ({
            recordId: record.recordId,
            mongoId: record._id,
          }))
        );
      }
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPrescription();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prescriptionId]);

  const handleSubmit = async (payload) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const updated = await prescriptionService.updatePrescription(prescriptionId, payload);
      navigate(`/veterinarian/prescriptions/${updated.prescriptionId}`);
    } catch (error) {
      setSubmitError(friendlyErrorFor(error));
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading prescription..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadPrescription}
      />
    );
  }

  if (!prescription) {
    return null;
  }

  if (prescription.status !== 'draft') {
    return (
      <ErrorMessage message="Only draft prescriptions can be edited. This prescription has already been signed or cancelled." />
    );
  }

  return (
    <div className="create-prescription-page">
      <div className="veterinarian-dashboard__header">
        <div>
          <h2>Edit Prescription</h2>
          <p>
            {prescription.petSnapshot?.name ? `${prescription.petSnapshot.name} — ` : ''}
            Prescription ID: {prescription.prescriptionId}
          </p>
        </div>
      </div>

      <PrescriptionForm
        initialValues={prescription}
        medicalRecordOptions={medicalRecordOptions}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        error={submitError}
        submitLabel="Save Changes"
        onCancel={() => navigate(`/veterinarian/prescriptions/${prescription.prescriptionId}`)}
      />

      <Link
        to={`/veterinarian/prescriptions/${prescription.prescriptionId}`}
        className="medical-record-form__back-link"
      >
        Back to prescription
      </Link>
    </div>
  );
}
