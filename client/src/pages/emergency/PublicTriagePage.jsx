import { useState } from 'react';
import { Link } from 'react-router-dom';
import { triageService } from '../../services/triageService';
import { TriageQuestionnaire } from '../../components/triage/TriageQuestionnaire';
import { TriageRiskBanner } from '../../components/triage/TriageRiskBanner';
import { TriageReasons } from '../../components/triage/TriageReasons';
import { FirstAidGuidance } from '../../components/triage/FirstAidGuidance';
import { TriageDisclaimer } from '../../components/triage/TriageDisclaimer';
import { ErrorMessage } from '../../components/common/ErrorMessage';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Please review your answers and try again.',
    403: 'This request could not be processed.',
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

const emptyAnswers = {
  species: '',
  symptomCodes: [],
};

export function PublicTriagePage() {
  const [answers, setAnswers] = useState(emptyAnswers);
  const [result, setResult] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const assessment = await triageService.assessPublic(answers);
      setResult(assessment);
    } catch (error) {
      setSubmitError(friendlyErrorFor(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReassess = () => {
    setAnswers(emptyAnswers);
    setResult(null);
    setSubmitError(null);
  };

  if (result) {
    return (
      <div className="triage-result-page">
        <h1>Your pet's urgency assessment</h1>
        <TriageRiskBanner riskLevel={result.riskLevel} assessmentStatus={result.assessmentStatus} />
        <TriageReasons reasons={result.reasons} />
        <FirstAidGuidance guidance={result.safeFirstAidGuidance} recommendedAction={result.recommendedAction} />
        <TriageDisclaimer text={result.disclaimer} />

        <p className="pet-form__notice">
          Sign in or create an account to save assessments to your pet's history and access
          emergency clinic matching.
        </p>

        <div className="appointment-booking-form__actions">
          <Link to="/login" className="btn btn--primary">
            Sign in for full emergency support
          </Link>
          <button type="button" className="btn btn--secondary" onClick={handleReassess}>
            Start a new assessment
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="triage-page">
      <h1>Pet Emergency Triage</h1>
      <p className="pet-form__notice">
        Answer a few questions about your pet's symptoms to get a rule-based urgency assessment.
        This does not require an account.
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
