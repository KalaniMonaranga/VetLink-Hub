import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminEmergencyService } from '../../../services/adminEmergencyService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { AdminDetailSection } from '../../../components/admin/AdminDetailSection';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access emergency monitoring.',
    404: 'This emergency request was not found.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load this emergency request right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

function formatDateTime(value) {
  if (!value) return 'Not set';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Not set';
  return parsed.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function AdminEmergencyDetailsPage() {
  const { emergencyRequestId } = useParams();

  const [request, setRequest] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadRequest = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminEmergencyService.getEmergency(emergencyRequestId);
      setRequest(result);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRequest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emergencyRequestId]);

  if (isLoading) {
    return <AppLoader label="Loading emergency request details..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadRequest}
      />
    );
  }

  return (
    <div className="admin-page">
      <Link to="/admin/emergencies" className="pet-form__back-link">
        Back to Emergencies
      </Link>

      <header className="admin-page-header">
        <div>
          <h2>Emergency Request</h2>
          <p className="admin-page__id">{request.emergencyRequestId}</p>
        </div>
        <StatusBadge status={request.status} />
      </header>

      <p className="pet-form__notice">
        Admin monitoring is read-only. Triage outcomes cannot be altered from this view.
      </p>

      <AdminDetailSection
        title="Request Information"
        fields={[
          { label: 'Pet', value: request.petSnapshot?.name },
          { label: 'Owner-reported Urgency', value: request.ownerReportedUrgency },
          { label: 'Requested Service', value: request.requestedService },
          { label: 'Requested At', value: formatDateTime(request.createdAt) },
          { label: 'Selected At', value: formatDateTime(request.selectedAt) },
          { label: 'Accepted At', value: formatDateTime(request.acceptedAt) },
          { label: 'Completed At', value: formatDateTime(request.completedAt) },
        ]}
      />

      {request.description && (
        <AdminDetailSection title="Description" fields={[{ label: 'Details', value: request.description }]} />
      )}

      {request.cancellationReason && (
        <AdminDetailSection
          title="Cancellation Reason"
          fields={[{ label: 'Reason', value: request.cancellationReason }]}
        />
      )}

      {Array.isArray(request.matchedClinics) && request.matchedClinics.length > 0 && (
        <AdminDetailSection title="Matched Clinics">
          <ul className="admin-list">
            {request.matchedClinics.map((match) => (
              <li key={match.clinicId}>
                {match.clinicId} &middot; {match.distanceKm?.toFixed?.(1) ?? match.distanceKm} km &middot; score{' '}
                {match.totalScore}
              </li>
            ))}
          </ul>
        </AdminDetailSection>
      )}
    </div>
  );
}
