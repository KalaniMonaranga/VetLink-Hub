import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { emergencyRequestService } from '../../services/emergencyRequestService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { EmergencySummary } from '../../components/emergency/EmergencySummary';
import { EmergencyRequestList } from '../../components/emergency/EmergencyRequestList';
import { isTerminalEmergencyStatus } from '../../utils/emergencyLabels';
import { useEmergencyRealtime } from '../../hooks/useEmergencyRealtime';

const FILTERS = [
  { key: 'active', label: 'Active' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'all', label: 'All' },
];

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

export function OwnerEmergencyRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [activeFilter, setActiveFilter] = useState('active');

  const loadRequests = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await emergencyRequestService.getOwnerEmergencyRequests();
      setRequests(Array.isArray(result) ? result : []);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  useEmergencyRealtime(
    useCallback(() => {
      loadRequests();
    }, [])
  );

  const filteredRequests = useMemo(() => {
    if (activeFilter === 'all') return requests;
    if (activeFilter === 'active') return requests.filter((r) => !isTerminalEmergencyStatus(r.status));
    if (activeFilter === 'completed') return requests.filter((r) => r.status === 'completed');
    if (activeFilter === 'cancelled') return requests.filter((r) => r.status === 'cancelled');
    return requests;
  }, [requests, activeFilter]);

  if (isLoading) {
    return <AppLoader label="Loading emergency requests..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadRequests}
      />
    );
  }

  return (
    <div className="emergency-requests-page">
      <div className="owner-appointments-page__header">
        <div>
          <h2>Emergency Requests</h2>
          <p>Track the status of your emergency requests.</p>
        </div>
        <Link to="/owner/emergency/triage" className="btn btn--primary">
          Start Emergency Request
        </Link>
      </div>

      {requests.length === 0 ? (
        <EmptyState
          title="No emergency requests yet"
          message="Start an emergency request when your pet needs urgent veterinary attention."
          actionLabel="Start Emergency Request"
          actionTo="/owner/emergency/triage"
        />
      ) : (
        <>
          <EmergencySummary requests={requests} />

          <div className="appointment-filter-tabs" role="tablist" aria-label="Filter emergency requests">
            {FILTERS.map((filter) => (
              <button
                key={filter.key}
                type="button"
                role="tab"
                aria-selected={activeFilter === filter.key}
                className={`appointment-filter-tab${
                  activeFilter === filter.key ? ' appointment-filter-tab--active' : ''
                }`}
                onClick={() => setActiveFilter(filter.key)}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {filteredRequests.length > 0 ? (
            <EmergencyRequestList requests={filteredRequests} />
          ) : (
            <EmptyState
              title="No emergency requests in this view"
              message="Try a different filter to see other requests."
            />
          )}
        </>
      )}
    </div>
  );
}
