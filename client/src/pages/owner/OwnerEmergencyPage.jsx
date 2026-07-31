import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { emergencyRequestService } from '../../services/emergencyRequestService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmergencyRequestList } from '../../components/emergency/EmergencyRequestList';
import { isTerminalEmergencyStatus } from '../../utils/emergencyLabels';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Please review the emergency information and try again.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to access this emergency request.',
    404: 'Emergency request, pet or clinic information was not found.',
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

export function OwnerEmergencyPage() {
  const [activeRequests, setActiveRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadActiveRequests = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await emergencyRequestService.getOwnerEmergencyRequests();
      const requests = Array.isArray(result) ? result : [];
      setActiveRequests(requests.filter((r) => !isTerminalEmergencyStatus(r.status)));
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadActiveRequests();
  }, []);

  return (
    <div className="owner-emergency-page">
      <div className="emergency-hero">
        <h2>Emergency Assistance</h2>
        <p>
          Start an emergency request to report your pet's symptoms and find nearby emergency
          veterinary clinics.
        </p>
        <p className="emergency-notice">
          This tool provides rule-based urgency guidance based on your own assessment and does
          not replace examination, diagnosis or treatment by a qualified veterinarian.
        </p>
        <p className="emergency-notice emergency-notice--urgent">
          If your pet is in immediate danger, contact an emergency veterinary clinic directly
          while completing this request.
        </p>

        <div className="emergency-hero__actions">
          <Link to="/owner/emergency/triage" className="btn btn--primary emergency-hero__action">
            Start Emergency Request
          </Link>
          <Link to="/owner/pets" className="btn btn--secondary emergency-hero__action">
            Get a Rule-Based Urgency Assessment
          </Link>
        </div>
      </div>

      {isLoading && <AppLoader label="Loading active emergency requests..." />}

      {!isLoading && loadError && (
        <ErrorMessage
          message={loadError.message}
          details={loadError.details}
          requestId={loadError.requestId}
          onRetry={loadActiveRequests}
        />
      )}

      {!isLoading && !loadError && activeRequests.length > 0 && (
        <section aria-labelledby="active-emergency-heading">
          <h3 id="active-emergency-heading">Active Emergency Requests</h3>
          <EmergencyRequestList requests={activeRequests} />
        </section>
      )}

      <Link to="/owner/emergencies" className="pet-form__back-link">
        View Emergency Request History
      </Link>
      <Link to="/owner/triage-history" className="pet-form__back-link">
        View Triage Assessment History
      </Link>
    </div>
  );
}
