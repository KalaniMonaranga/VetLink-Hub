import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { prescriptionService } from '../../services/prescriptionService';
import { veterinarianService } from '../../services/veterinarianService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { PrescriptionSummary } from '../../components/prescriptions/PrescriptionSummary';
import { PrescriptionList } from '../../components/prescriptions/PrescriptionList';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Please review the prescription information.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to access this prescription or patient.',
    404: 'Prescription, patient or medical-record information was not found.',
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

export function PetPrescriptionsPage() {
  const { petId } = useParams();

  const [prescriptions, setPrescriptions] = useState([]);
  const [canCreatePrescription, setCanCreatePrescription] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadPrescriptions = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [result, veterinarian] = await Promise.all([
        prescriptionService.getPetPrescriptions(petId),
        veterinarianService.getMyVeterinarianProfile().catch(() => null),
      ]);
      setPrescriptions(Array.isArray(result) ? result : []);
      setCanCreatePrescription(veterinarian?.verificationStatus === 'approved');
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPrescriptions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [petId]);

  if (isLoading) {
    return <AppLoader label="Loading prescriptions..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadPrescriptions}
      />
    );
  }

  const latestPrescription = prescriptions.length > 0 ? prescriptions[0] : null;

  return (
    <div className="pet-prescriptions-page">
      <div className="veterinarian-dashboard__header">
        <div>
          <h2>Prescriptions</h2>
          <p>Pet ID: {petId}</p>
        </div>
        {canCreatePrescription && (
          <Link to={`/veterinarian/patients/${petId}/prescriptions/new`} className="btn btn--primary">
            Create Prescription
          </Link>
        )}
      </div>

      {latestPrescription?.petSnapshot ? (
        <PrescriptionSummary pet={latestPrescription.petSnapshot} />
      ) : (
        <p className="owner-reported-notice">
          No prescriptions exist yet for this patient, so a patient summary is not available.
        </p>
      )}

      <section aria-labelledby="prescription-list-heading">
        <h3 id="prescription-list-heading">Prescription History</h3>
        <PrescriptionList
          prescriptions={prescriptions}
          petId={petId}
          canCreatePrescription={canCreatePrescription}
        />
      </section>

      <Link to={`/veterinarian/patients/${petId}`} className="medical-record-form__back-link">
        Back to patient ledger
      </Link>
    </div>
  );
}
