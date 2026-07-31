import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { triageService } from '../../services/triageService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { TriageRiskBanner } from '../../components/triage/TriageRiskBanner';
import { TriageReasons } from '../../components/triage/TriageReasons';
import { FirstAidGuidance } from '../../components/triage/FirstAidGuidance';
import { TriageDisclaimer } from '../../components/triage/TriageDisclaimer';
import { EmergencyLocationForm } from '../../components/emergency/EmergencyLocationForm';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Please review the information and try again.',
    403: 'You do not have permission to access this assessment.',
    404: 'Triage assessment was not found.',
    409: 'An emergency request has already been created from this assessment.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load this assessment right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

export function TriageResultPage() {
  const { triageAssessmentId } = useParams();
  const navigate = useNavigate();

  const [assessment, setAssessment] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [showConfirm, setShowConfirm] = useState(false);
  const [location, setLocation] = useState({ latitude: '', longitude: '', addressText: '' });
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState(null);
  const creationInFlight = useRef(false);

  const loadAssessment = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await triageService.getAssessmentById(triageAssessmentId);
      setAssessment(result);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAssessment();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triageAssessmentId]);

  const handleConfirmEmergencyRequest = async () => {
    if (creationInFlight.current) return;
    if (Number.isNaN(Number(location.latitude)) || Number.isNaN(Number(location.longitude)) || location.latitude === '' || location.longitude === '') {
      setCreateError({ message: 'A valid location is required to request emergency help.' });
      return;
    }
    creationInFlight.current = true;
    setIsCreating(true);
    setCreateError(null);
    try {
      const emergencyRequest = await triageService.createEmergencyRequestFromAssessment(triageAssessmentId, {
        confirmed: true,
        latitude: Number(location.latitude),
        longitude: Number(location.longitude),
        addressText: location.addressText,
      });
      navigate(`/owner/emergency/clinics/${emergencyRequest.emergencyRequestId}`);
    } catch (error) {
      setCreateError(friendlyErrorFor(error));
    } finally {
      setIsCreating(false);
      creationInFlight.current = false;
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading assessment..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadAssessment}
      />
    );
  }

  const isLocationValid =
    location.latitude !== '' &&
    location.longitude !== '' &&
    !Number.isNaN(Number(location.latitude)) &&
    !Number.isNaN(Number(location.longitude));

  return (
    <div className="triage-result-page">
      <Link to="/owner/triage-history" className="pet-form__back-link">
        Back to Triage History
      </Link>
      <h1>Urgency assessment result</h1>

      <TriageRiskBanner riskLevel={assessment.riskLevel} assessmentStatus={assessment.assessmentStatus} />

      <dl className="pet-identity-grid">
        <div>
          <dt>Assessment ID</dt>
          <dd>{assessment.triageAssessmentId}</dd>
        </div>
        <div>
          <dt>Assessed on</dt>
          <dd>{new Date(assessment.assessedAt).toLocaleString()}</dd>
        </div>
      </dl>

      <TriageReasons reasons={assessment.reasons} />
      <FirstAidGuidance guidance={assessment.safeFirstAidGuidance} recommendedAction={assessment.recommendedAction} />
      <TriageDisclaimer text={assessment.disclaimer} />

      {createError && (
        <ErrorMessage message={createError.message} details={createError.details} requestId={createError.requestId} />
      )}

      <div className="appointment-booking-form__actions">
        {assessment.clinicSearchRecommended && (
          <Link to="/owner/emergency" className="btn btn--secondary">
            Find nearby clinics
          </Link>
        )}
        {!assessment.emergencyRequest && (
          <button type="button" className="btn btn--primary" onClick={() => setShowConfirm(true)}>
            {assessment.emergencyRequestSuggested ? 'Request Emergency Veterinary Help' : 'Contact a Veterinarian'}
          </button>
        )}
        <Link to="/owner/triage-history" className="btn btn--secondary">
          Reassess
        </Link>
      </div>

      <ConfirmDialog
        isOpen={showConfirm}
        title="Confirm emergency request"
        message="This will create an emergency request using this assessment's information. Please confirm your location."
        confirmLabel="Confirm and request help"
        processingLabel="Creating request..."
        isProcessing={isCreating}
        onConfirm={handleConfirmEmergencyRequest}
        onCancel={() => setShowConfirm(false)}
      >
        <EmergencyLocationForm location={location} onLocationChange={setLocation} />
        {!isLocationValid && (
          <p className="form-field__error" role="alert">
            A valid location is required to request emergency help.
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
