import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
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

export function EditVaccinationPage() {
  const { vaccinationId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const statePetId = location.state?.petId;
  const stateVaccination = location.state?.vaccination;

  const [vaccination, setVaccination] = useState(stateVaccination || null);
  const [petId, setPetId] = useState(statePetId || stateVaccination?.petSnapshot?.petId || null);
  const [isLoading, setIsLoading] = useState(!stateVaccination);
  const [loadError, setLoadError] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (stateVaccination) {
      setIsLoading(false);
      return;
    }

    if (!statePetId) {
      setLoadError({
        message:
          'This vaccination record could not be loaded directly. Please open Edit from the patient vaccination list.',
      });
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const records = await vaccinationService.getPetVaccinations(statePetId);
        const found = (Array.isArray(records) ? records : []).find(
          (record) => record.vaccinationId === vaccinationId
        );
        if (cancelled) return;
        if (!found) {
          setLoadError({ message: 'Vaccination record or patient information was not found.' });
        } else {
          setVaccination(found);
          setPetId(statePetId);
        }
      } catch (error) {
        if (!cancelled) setLoadError(friendlyErrorFor(error));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vaccinationId]);

  const handleSubmit = async (payload) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await vaccinationService.updateVaccination(vaccinationId, payload);
      navigate(`/veterinarian/patients/${petId}/vaccinations`, {
        state: { vaccinationUpdated: true },
      });
    } catch (error) {
      setSubmitError(friendlyErrorFor(error));
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading vaccination record..." />;
  }

  if (loadError) {
    return <ErrorMessage message={loadError.message} details={loadError.details} requestId={loadError.requestId} />;
  }

  if (!vaccination) {
    return null;
  }

  return (
    <div className="create-vaccination-page">
      <div className="veterinarian-dashboard__header">
        <div>
          <h2>Edit Vaccination</h2>
          <p>Record ID: {vaccination.vaccinationId}</p>
        </div>
      </div>

      <p className="owner-reported-notice">
        Vaccination records and schedules should be reviewed by a qualified veterinarian.
      </p>

      <VaccinationForm
        initialValues={vaccination}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        error={submitError}
        submitLabel="Save Changes"
        onCancel={() => navigate(`/veterinarian/patients/${petId}/vaccinations`)}
      />

      <Link to={`/veterinarian/patients/${petId}/vaccinations`} className="medical-record-form__back-link">
        Back to vaccinations
      </Link>
    </div>
  );
}
