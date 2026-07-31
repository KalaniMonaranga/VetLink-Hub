import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { petService } from '../../services/petService';
import { triageService } from '../../services/triageService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { TriageQuestionnaire } from '../../components/triage/TriageQuestionnaire';
import { TriageDisclaimer } from '../../components/triage/TriageDisclaimer';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Please review your answers and try again.',
    403: 'You do not have permission to assess this pet.',
    404: 'Pet was not found.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to complete the assessment right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

export function OwnerTriagePage() {
  const { petId } = useParams();
  const navigate = useNavigate();

  const [pet, setPet] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [answers, setAnswers] = useState({ species: '', symptomCodes: [] });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const submissionInFlight = useRef(false);

  const loadPet = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await petService.getPet(petId);
      setPet(result);
      setAnswers((prev) => ({ ...prev, species: result.species }));
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPet();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [petId]);

  const handleSubmit = async () => {
    if (submissionInFlight.current) return;
    submissionInFlight.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const assessment = await triageService.assessForPet(petId, answers);
      navigate(`/owner/triage/${assessment.triageAssessmentId}`, { replace: true });
    } catch (error) {
      setSubmitError(friendlyErrorFor(error));
    } finally {
      setIsSubmitting(false);
      submissionInFlight.current = false;
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading pet information..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadPet}
      />
    );
  }

  return (
    <div className="triage-page">
      <Link to="/owner/emergency" className="pet-form__back-link">
        Back to Emergency Assistance
      </Link>
      <h1>Emergency Triage for {pet?.name}</h1>
      <p className="pet-form__notice">
        Answer a few questions about {pet?.name}'s symptoms to get a rule-based urgency
        assessment.
      </p>
      <TriageDisclaimer />

      {submitError && (
        <ErrorMessage
          message={submitError.message}
          details={submitError.details}
          requestId={submitError.requestId}
        />
      )}

      <TriageQuestionnaire
        answers={answers}
        onAnswersChange={setAnswers}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}
