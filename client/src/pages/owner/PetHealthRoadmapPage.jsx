import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { petService } from '../../services/petService';
import { healthRoadmapService } from '../../services/healthRoadmapService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { HealthRoadmapSummary } from '../../components/health-roadmap/HealthRoadmapSummary';
import { HealthRoadmapTimeline } from '../../components/health-roadmap/HealthRoadmapTimeline';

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

export function PetHealthRoadmapPage() {
  const { petId } = useParams();

  const [pet, setPet] = useState(null);
  const [roadmap, setRoadmap] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadData = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [petResult, roadmapResult] = await Promise.all([
        petService.getPet(petId),
        healthRoadmapService.getPetHealthRoadmap(petId),
      ]);
      setPet(petResult);
      setRoadmap(roadmapResult);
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
    return <AppLoader label="Loading health roadmap..." />;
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

  const overdueEvents = roadmap?.overdueVaccinationEvents || [];
  const upcomingEvents = roadmap?.upcomingVaccinationEvents || [];
  const completedEvents = roadmap?.completedHealthEvents || [];
  const breedAwareness = roadmap?.breedHealthAwareness || [];
  const totalItems =
    overdueEvents.length + upcomingEvents.length + completedEvents.length + breedAwareness.length;

  return (
    <div className="pet-health-roadmap-page">
      <Link to={`/owner/pets/${petId}`} className="pet-form__back-link">
        Back to Pet Passport
      </Link>

      <header className="pet-health-roadmap-page__header">
        <h2>Smart Health Roadmap</h2>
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

      <p className="roadmap-notice">
        This is a rule-based Smart Health Roadmap. The Smart Health Roadmap provides rule-based
        health reminders and planning support. It does not replace examination, diagnosis or
        treatment by a qualified veterinarian.
      </p>
      {roadmap?.disclaimer && <p className="roadmap-notice">{roadmap.disclaimer}</p>}

      {totalItems > 0 ? (
        <>
          <HealthRoadmapSummary
            vaccinationStatus={roadmap?.vaccinationStatus}
            weightHistory={roadmap?.weightHistory}
          />

          <HealthRoadmapTimeline title="Overdue" events={overdueEvents} />
          <HealthRoadmapTimeline title="Upcoming" events={upcomingEvents} />
          <HealthRoadmapTimeline title="Breed Health Awareness" events={breedAwareness} />
          <HealthRoadmapTimeline title="Completed" events={completedEvents} />
        </>
      ) : (
        <EmptyState
          title="No health roadmap items available"
          message="Health planning items will appear when sufficient pet and medical information is available."
        />
      )}
    </div>
  );
}
