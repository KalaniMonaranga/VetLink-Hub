import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { petService } from '../../services/petService';
import { triageService } from '../../services/triageService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { TriageRiskBanner } from '../../components/triage/TriageRiskBanner';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to view this information.',
    404: 'Pet information was not found.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load triage history right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

export function TriageHistoryPage() {
  const [pets, setPets] = useState([]);
  const [assessmentsByPet, setAssessmentsByPet] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadHistory = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const petList = await petService.getPets();
      setPets(Array.isArray(petList) ? petList : []);

      const entries = await Promise.all(
        (petList || []).map(async (pet) => {
          const assessments = await triageService.getAssessmentsForPet(pet.petId);
          return [pet.petId, assessments];
        })
      );
      setAssessmentsByPet(Object.fromEntries(entries));
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  if (isLoading) {
    return <AppLoader label="Loading triage history..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadHistory}
      />
    );
  }

  const allAssessments = pets
    .flatMap((pet) => (assessmentsByPet[pet.petId] || []).map((a) => ({ ...a, petName: pet.name })))
    .sort((a, b) => new Date(b.assessedAt) - new Date(a.assessedAt));

  return (
    <div className="triage-history-page">
      <h1>Triage History</h1>

      {allAssessments.length === 0 ? (
        <EmptyState
          title="No triage assessments yet"
          message="Start an emergency triage assessment from a pet's profile to see it here."
          actionLabel="View my pets"
          actionTo="/owner/pets"
        />
      ) : (
        <ul className="triage-history-list">
          {allAssessments.map((assessment) => (
            <li key={assessment.triageAssessmentId} className="triage-history-item">
              <Link to={`/owner/triage/${assessment.triageAssessmentId}`} className="triage-history-item__link">
                <div className="triage-history-item__header">
                  <span className="triage-history-item__pet">{assessment.petName}</span>
                  <TriageRiskBanner riskLevel={assessment.riskLevel} assessmentStatus={assessment.assessmentStatus} />
                </div>
                <span className="triage-history-item__date">
                  {new Date(assessment.assessedAt).toLocaleString()}
                </span>
                <span className="triage-history-item__id">{assessment.triageAssessmentId}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
