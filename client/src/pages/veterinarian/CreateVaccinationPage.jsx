import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { vaccinationService } from '../../services/vaccinationService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { VaccinationForm } from '../../components/veterinarian-vaccinations/VaccinationForm';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Please review the vaccination information.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to access this vaccination record or patient.',
    404: 'Vaccination record or patient information was not found.',
    409: 'This vaccination record conflicts with its current state or another record.',
    422: 'The vaccination information could not be processed.',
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

export function CreateVaccinationPage() {
  const { petId } = useParams();
  const navigate = useNavigate();

  const [existingVaccinations, setExistingVaccinations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadContext = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await vaccinationService.getPetVaccinations(petId);
      setExistingVaccinations(Array.isArray(result) ? result : []);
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

  const handleSubmit = async (payload) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await vaccinationService.recordVaccination(petId, payload);
      navigate(`/veterinarian/patients/${petId}/vaccinations`, {
        state: { vaccinationCreated: true },
      });
    } catch (error) {
      setSubmitError(friendlyErrorFor(error));
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading patient vaccination context..." />;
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
    <div className="create-vaccination-page">
      <div className="veterinarian-dashboard__header">
        <div>
          <h2>Record Vaccination</h2>
          <p>Pet ID: {petId}</p>
        </div>
      </div>

      <p className="owner-reported-notice">
        Vaccination records and schedules should be reviewed by a qualified veterinarian.
      </p>

      {existingVaccinations.length > 0 && (
        <p className="owner-reported-notice">
          This patient has {existingVaccinations.length} existing vaccination record
          {existingVaccinations.length === 1 ? '' : 's'} on file.
        </p>
      )}

      <VaccinationForm
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        error={submitError}
        submitLabel="Record Vaccination"
        onCancel={() => navigate(`/veterinarian/patients/${petId}/vaccinations`)}
      />

      <Link to={`/veterinarian/patients/${petId}/vaccinations`} className="medical-record-form__back-link">
        Back to vaccinations
      </Link>
    </div>
  );
}
