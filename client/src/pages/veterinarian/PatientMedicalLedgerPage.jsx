import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { medicalRecordService } from '../../services/medicalRecordService';
import { veterinarianService } from '../../services/veterinarianService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { PatientSummary } from '../../components/medical-ledger/PatientSummary';
import { MedicalRecordTimeline } from '../../components/medical-ledger/MedicalRecordTimeline';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Please review the medical-record information.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to access this patient or medical record.',
    404: 'Patient or medical record information was not found.',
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

export function PatientMedicalLedgerPage() {
  const { petId } = useParams();

  const [records, setRecords] = useState([]);
  const [canCreateRecord, setCanCreateRecord] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadRecords = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [result, veterinarian] = await Promise.all([
        medicalRecordService.getPetMedicalRecords(petId),
        veterinarianService.getMyVeterinarianProfile().catch(() => null),
      ]);
      setRecords(Array.isArray(result) ? result : []);
      setCanCreateRecord(veterinarian?.verificationStatus === 'approved');
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [petId]);

  if (isLoading) {
    return <AppLoader label="Loading patient records..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadRecords}
      />
    );
  }

  const latestRecord = records.length > 0 ? records[0] : null;

  return (
    <div className="patient-medical-ledger">
      <div className="veterinarian-dashboard__header">
        <div>
          <h2>Patient Medical Ledger</h2>
          <p>Pet ID: {petId}</p>
        </div>
        <div className="patient-medical-ledger__actions">
          <Link to={`/veterinarian/patients/${petId}/appointments`} className="btn btn--secondary">
            Appointments
          </Link>
          <Link to={`/veterinarian/patients/${petId}/vaccinations`} className="btn btn--secondary">
            Vaccinations
          </Link>
          <Link to={`/veterinarian/patients/${petId}/prescriptions`} className="btn btn--secondary">
            Prescriptions
          </Link>
          {canCreateRecord && (
            <Link to={`/veterinarian/patients/${petId}/medical-records/new`} className="btn btn--primary">
              Add Medical Record
            </Link>
          )}
        </div>
      </div>

      {latestRecord?.petSnapshot ? (
        <PatientSummary pet={latestRecord.petSnapshot} />
      ) : (
        <p className="owner-reported-notice">
          No medical records exist yet for this patient, so a patient summary is not available.
        </p>
      )}

      <section aria-labelledby="medical-record-timeline-heading">
        <h3 id="medical-record-timeline-heading">Medical Record Timeline</h3>
        <MedicalRecordTimeline records={records} petId={petId} canCreateRecord={canCreateRecord} />
      </section>
    </div>
  );
}
