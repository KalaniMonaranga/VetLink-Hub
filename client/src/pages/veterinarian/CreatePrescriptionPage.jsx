import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { prescriptionService } from '../../services/prescriptionService';
import { medicalConflictService } from '../../services/medicalConflictService';
import { medicalRecordService } from '../../services/medicalRecordService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { PrescriptionSummary } from '../../components/prescriptions/PrescriptionSummary';
import { PrescriptionForm } from '../../components/prescriptions/PrescriptionForm';
import { ConflictAlertPanel } from '../../components/prescriptions/ConflictAlertPanel';
import { CONFLICT_DISCLAIMER } from '../../config/prescriptionConstants';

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

export function CreatePrescriptionPage() {
  const { petId } = useParams();
  const navigate = useNavigate();

  const [patient, setPatient] = useState(null);
  const [medicalRecordOptions, setMedicalRecordOptions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [pendingPayload, setPendingPayload] = useState(null);
  const [previewResult, setPreviewResult] = useState(null);
  const [isChecking, setIsChecking] = useState(false);
  const [checkError, setCheckError] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const loadContext = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [prescriptions, records] = await Promise.all([
        prescriptionService.getPetPrescriptions(petId),
        medicalRecordService.getPetMedicalRecords(petId).catch(() => []),
      ]);
      const latest = Array.isArray(prescriptions) && prescriptions.length > 0 ? prescriptions[0] : null;
      setPatient(latest?.petSnapshot || { petId });
      setMedicalRecordOptions(
        (Array.isArray(records) ? records : []).map((record) => ({
          recordId: record.recordId,
          mongoId: record._id,
        }))
      );
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadContext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [petId]);

  const handleFormSubmit = async (payload) => {
    setPendingPayload(payload);
    setPreviewResult(null);
    setCheckError(null);
    setSubmitError(null);
    setIsChecking(true);
    try {
      const result = await medicalConflictService.checkConflicts(petId, payload.items);
      setPreviewResult(result);
    } catch (error) {
      setCheckError(friendlyErrorFor(error));
    } finally {
      setIsChecking(false);
    }
  };

  const handleConfirmCreate = async () => {
    if (!pendingPayload) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const { prescription } = await prescriptionService.createPrescription(petId, pendingPayload);
      navigate(`/veterinarian/prescriptions/${prescription.prescriptionId}`, {
        state: { prescriptionCreated: true },
      });
    } catch (error) {
      setSubmitError(friendlyErrorFor(error));
      setIsSubmitting(false);
    }
  };

  const handleEditAfterPreview = () => {
    setPreviewResult(null);
    setPendingPayload(null);
    setCheckError(null);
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
        onRetry={loadContext}
      />
    );
  }

  return (
    <div className="create-prescription-page">
      <div className="veterinarian-dashboard__header">
        <div>
          <h2>Create Prescription</h2>
          <p>
            {patient?.name ? `${patient.name} — ` : ''}
            Pet ID: {patient?.petId || petId}
          </p>
        </div>
      </div>

      <p className="conflict-warning-notice">{CONFLICT_DISCLAIMER}</p>

      {patient && <PrescriptionSummary pet={patient} />}

      {!previewResult && (
        <PrescriptionForm
          medicalRecordOptions={medicalRecordOptions}
          onSubmit={handleFormSubmit}
          isSubmitting={isChecking}
          error={checkError}
          submitLabel={isChecking ? 'Checking conflicts...' : 'Check Conflicts and Continue'}
          onCancel={() => navigate(`/veterinarian/patients/${petId}/prescriptions`)}
        />
      )}

      {previewResult && (
        <div className="create-prescription-page__preview">
          <ConflictAlertPanel
            summary={previewResult.summary}
            alerts={previewResult.alerts}
            disclaimer={previewResult.disclaimer}
          />

          {submitError && (
            <ErrorMessage
              message={submitError.message}
              details={submitError.details}
              requestId={submitError.requestId}
            />
          )}

          <div className="prescription-form__actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={handleConfirmCreate}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Creating...' : 'Create Prescription'}
            </button>
            <button type="button" className="btn btn--secondary" onClick={handleEditAfterPreview} disabled={isSubmitting}>
              Edit Medications
            </button>
          </div>
        </div>
      )}

      <Link to={`/veterinarian/patients/${petId}/prescriptions`} className="medical-record-form__back-link">
        Back to prescriptions
      </Link>
    </div>
  );
}
