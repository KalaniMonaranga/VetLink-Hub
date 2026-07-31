import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { petService } from '../../services/petService';
import { vaccinationService } from '../../services/vaccinationService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { VaccinationSummary } from '../../components/vaccinations/VaccinationSummary';
import { VaccinationList } from '../../components/vaccinations/VaccinationList';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Unable to load this pet’s health information.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to view this pet’s health information.',
    404: 'Pet or health information not found.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load health information right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

export function PetVaccinationsPage() {
  const { petId } = useParams();

  const [pet, setPet] = useState(null);
  const [vaccinations, setVaccinations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadData = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [petResult, vaccinationsResult] = await Promise.all([
        petService.getPet(petId),
        vaccinationService.getPetVaccinations(petId),
      ]);
      setPet(petResult);
      setVaccinations(vaccinationsResult);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [petId]);

  if (isLoading) {
    return <AppLoader label="Loading vaccination records..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadData}
      />
    );
  }

  return (
    <div className="pet-vaccinations-page">
      <Link to={`/owner/pets/${petId}`} className="pet-form__back-link">
        Back to Pet Passport
      </Link>

      <header className="pet-vaccinations-page__header">
        <h2>Vaccinations</h2>
        <dl className="pet-identity-grid">
          <div>
            <dt>Pet name</dt>
            <dd>{pet?.name || 'Not provided'}</dd>
          </div>
          <div>
            <dt>Pet ID</dt>
            <dd>{pet?.petId || 'Not provided'}</dd>
          </div>
        </dl>
      </header>

      {vaccinations.length > 0 ? (
        <>
          <VaccinationSummary vaccinations={vaccinations} />
          <section aria-labelledby="vaccination-records-heading">
            <h3 id="vaccination-records-heading">Vaccination Records</h3>
            <VaccinationList vaccinations={vaccinations} />
          </section>
        </>
      ) : (
        <EmptyState
          title="No vaccination records yet"
          message="Vaccination records added by an authorized veterinarian will appear here."
        />
      )}
    </div>
  );
}
