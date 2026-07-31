import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { vaccinationService } from '../../services/vaccinationService';
import { veterinarianService } from '../../services/veterinarianService';
import { useAuth } from '../../context/AuthContext';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { VeterinarianVaccinationSummary } from '../../components/veterinarian-vaccinations/VeterinarianVaccinationSummary';
import { VeterinarianVaccinationList } from '../../components/veterinarian-vaccinations/VeterinarianVaccinationList';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Please review the vaccination information.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to access this vaccination record or patient.',
    404: 'Vaccination record or patient information was not found.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to process vaccination information right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

export function VeterinarianPetVaccinationsPage() {
  const { petId } = useParams();
  const { user } = useAuth();

  const [vaccinations, setVaccinations] = useState([]);
  const [isApprovedVeterinarian, setIsApprovedVeterinarian] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [verifyingId, setVerifyingId] = useState(null);
  const [verifyError, setVerifyError] = useState(null);

  const loadVaccinations = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [result, veterinarian] = await Promise.all([
        vaccinationService.getPetVaccinations(petId),
        veterinarianService.getMyVeterinarianProfile().catch(() => null),
      ]);
      setVaccinations(Array.isArray(result) ? result : []);
      setIsApprovedVeterinarian(veterinarian?.verificationStatus === 'approved');
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadVaccinations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [petId]);

  const handleVerify = async (vaccinationId) => {
    setVerifyingId(vaccinationId);
    setVerifyError(null);
    try {
      const verified = await vaccinationService.verifyVaccination(vaccinationId);
      setVaccinations((prev) =>
        prev.map((vaccination) => (vaccination.vaccinationId === vaccinationId ? verified : vaccination))
      );
    } catch (error) {
      setVerifyError(friendlyErrorFor(error));
    } finally {
      setVerifyingId(null);
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading vaccination records..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadVaccinations}
      />
    );
  }

  return (
    <div className="veterinarian-vaccinations-page">
      <div className="veterinarian-dashboard__header">
        <div>
          <h2>Vaccinations</h2>
          <p>Pet ID: {petId}</p>
        </div>
        {isApprovedVeterinarian && (
          <Link to={`/veterinarian/patients/${petId}/vaccinations/new`} className="btn btn--primary">
            Record Vaccination
          </Link>
        )}
      </div>

      <p className="owner-reported-notice">
        Vaccination records and schedules should be reviewed by a qualified veterinarian.
      </p>

      {vaccinations.length > 0 && <VeterinarianVaccinationSummary vaccinations={vaccinations} />}

      {verifyError && (
        <ErrorMessage
          message={verifyError.message}
          details={verifyError.details}
          requestId={verifyError.requestId}
        />
      )}

      <section aria-labelledby="veterinarian-vaccination-list-heading">
        <h3 id="veterinarian-vaccination-list-heading">Vaccination History</h3>
        <VeterinarianVaccinationList
          vaccinations={vaccinations}
          petId={petId}
          canRecordVaccination={isApprovedVeterinarian}
          isApprovedVeterinarian={isApprovedVeterinarian}
          currentVeterinarianUserId={user?.id}
          onVerify={handleVerify}
          verifyingId={verifyingId}
        />
      </section>

      <Link to={`/veterinarian/patients/${petId}`} className="medical-record-form__back-link">
        Back to patient ledger
      </Link>
    </div>
  );
}
