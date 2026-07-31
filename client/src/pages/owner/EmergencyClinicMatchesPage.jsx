import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { emergencyRequestService } from '../../services/emergencyRequestService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { EmergencyClinicList } from '../../components/emergency/EmergencyClinicList';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Please review the emergency information and try again.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to access this emergency request.',
    404: 'Emergency request, pet or clinic information was not found.',
    409: 'The emergency request conflicts with an existing active request or clinic selection. Refresh and try again.',
    422: 'The emergency information could not be processed. Review the answers and try again.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to process the emergency request right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

export function EmergencyClinicMatchesPage() {
  const { emergencyRequestId } = useParams();
  const navigate = useNavigate();

  const [matches, setMatches] = useState([]);
  const [disclaimer, setDisclaimer] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const matchInFlight = useRef(false);

  const [selectingClinicId, setSelectingClinicId] = useState(null);
  const [selectError, setSelectError] = useState(null);
  const selectionInFlight = useRef(false);

  const runMatching = async () => {
    if (matchInFlight.current) return;
    matchInFlight.current = true;
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await emergencyRequestService.matchEmergencyClinics(emergencyRequestId);
      setMatches(Array.isArray(result?.matches) ? result.matches : []);
      setDisclaimer(result?.disclaimer || '');
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
      matchInFlight.current = false;
    }
  };

  useEffect(() => {
    runMatching();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emergencyRequestId]);

  const handleSelectClinic = async (clinicId) => {
    if (selectionInFlight.current) return;
    selectionInFlight.current = true;
    setSelectingClinicId(clinicId);
    setSelectError(null);

    try {
      await emergencyRequestService.selectEmergencyClinic(emergencyRequestId, clinicId);
      navigate(`/owner/emergencies/${emergencyRequestId}`, {
        state: { emergencyClinicSelected: true },
      });
    } catch (error) {
      setSelectError(friendlyErrorFor(error));
      setSelectingClinicId(null);
    } finally {
      selectionInFlight.current = false;
    }
  };

  if (isLoading) {
    return <AppLoader label="Finding nearby emergency clinics..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={runMatching}
      />
    );
  }

  return (
    <div className="emergency-clinic-matches-page">
      <Link to={`/owner/emergencies/${emergencyRequestId}`} className="pet-form__back-link">
        View Request Details
      </Link>

      <div className="owner-emergency-page__header">
        <h2>Nearby Emergency Clinics</h2>
        <p>
          Clinics are ranked using distance, emergency capability, service availability and
          current operating information.
        </p>
        {disclaimer && <p className="emergency-notice">{disclaimer}</p>}
      </div>

      {selectError && (
        <ErrorMessage
          message={selectError.message}
          details={selectError.details}
          requestId={selectError.requestId}
        />
      )}

      {matches.length === 0 ? (
        <EmptyState
          title="No matching clinics found"
          message="No emergency-capable clinics were found near this location. Try running the search again or contact an emergency clinic directly."
        />
      ) : (
        <EmergencyClinicList
          matches={matches}
          selectedClinicId={null}
          selectingClinicId={selectingClinicId}
          onSelect={handleSelectClinic}
        />
      )}
    </div>
  );
}
