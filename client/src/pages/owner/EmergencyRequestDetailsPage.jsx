import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { emergencyRequestService } from '../../services/emergencyRequestService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmergencyStatusBadge } from '../../components/emergency/EmergencyStatusBadge';
import {
  formatUrgencyLabel,
  isEmergencyRequestCancellable,
  isTerminalEmergencyStatus,
  findSelectedClinicId,
} from '../../utils/emergencyLabels';
import { formatAppointmentDate, formatAppointmentTime } from '../../utils/appointmentDate';

const POLL_INTERVAL_MS = 20000;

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

export function EmergencyRequestDetailsPage() {
  const { emergencyRequestId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [request, setRequest] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [cancellationReason, setCancellationReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState(null);
  const cancellationInFlight = useRef(false);

  const loadRequest = useCallback(async () => {
    try {
      const result = await emergencyRequestService.getEmergencyRequest(emergencyRequestId);
      setRequest(result);
      setLoadError(null);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  }, [emergencyRequestId]);

  useEffect(() => {
    setIsLoading(true);
    loadRequest();
  }, [loadRequest]);

  useEffect(() => {
    if (!request || isTerminalEmergencyStatus(request.status)) return undefined;

    const intervalId = setInterval(() => {
      loadRequest();
    }, POLL_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, [request, loadRequest]);

  useEffect(() => {
    if (location.state?.emergencyCreated) {
      setSuccessMessage('Emergency request submitted successfully.');
      navigate(location.pathname, { replace: true, state: {} });
    } else if (location.state?.emergencyClinicSelected) {
      setSuccessMessage('Clinic selected for your emergency request.');
      navigate(location.pathname, { replace: true, state: {} });
    } else if (location.state?.emergencyCancelled) {
      setSuccessMessage('Emergency request cancelled successfully.');
      navigate(location.pathname, { replace: true, state: {} });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const handleCancelRequest = () => {
    setIsCancelDialogOpen(true);
    setCancelError(null);
    setCancellationReason('');
  };

  const handleCancelDismiss = () => {
    if (isCancelling) return;
    setIsCancelDialogOpen(false);
    setCancelError(null);
  };

  const handleCancelConfirm = async () => {
    if (cancellationInFlight.current) return;

    if (!cancellationReason.trim()) {
      setCancelError({ message: 'A cancellation reason is required.' });
      return;
    }

    cancellationInFlight.current = true;
    setIsCancelling(true);
    setCancelError(null);

    try {
      const updated = await emergencyRequestService.cancelEmergencyRequest(
        emergencyRequestId,
        cancellationReason.trim()
      );
      setRequest(updated);
      setIsCancelDialogOpen(false);
      setSuccessMessage('Emergency request cancelled successfully.');
    } catch (error) {
      setCancelError(friendlyErrorFor(error));
    } finally {
      setIsCancelling(false);
      cancellationInFlight.current = false;
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading emergency request..." />;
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

  const canCancel = isEmergencyRequestCancellable(request.status);
  const canViewMatches = ['pending', 'matching', 'matched'].includes(request.status);
  const selectedClinicId = findSelectedClinicId(request);

  return (
    <div className="emergency-request-details">
      <Link to="/owner/emergencies" className="pet-form__back-link">
        Back to Emergency Requests
      </Link>

      {successMessage && (
        <p className="form-success" role="status">
          {successMessage}
        </p>
      )}

      <header className="appointment-details-page__header">
        <div className="appointment-details-page__title">
          <h2>{request.petSnapshot?.name || 'Emergency Request'}</h2>
          <EmergencyStatusBadge status={request.status} />
        </div>
        <p className="appointment-details-page__id">{request.emergencyRequestId}</p>
      </header>

      <div className="appointment-actions">
        <button type="button" className="btn btn--secondary" onClick={loadRequest}>
          Refresh Status
        </button>
        {canViewMatches && (
          <Link to={`/owner/emergency/clinics/${emergencyRequestId}`} className="btn btn--secondary">
            View Matched Clinics
          </Link>
        )}
        <Link to={`/owner/emergencies/${emergencyRequestId}/route`} className="btn btn--secondary">
          View Emergency Route
        </Link>
        {canCancel && (
          <button type="button" className="btn btn--danger" onClick={handleCancelRequest}>
            Cancel Request
          </button>
        )}
      </div>

      <dl className="appointment-details-grid">
        <div>
          <dt>Urgency</dt>
          <dd>{formatUrgencyLabel(request.ownerReportedUrgency)}</dd>
        </div>
        {request.symptoms?.length > 0 && (
          <div>
            <dt>Symptoms</dt>
            <dd>{request.symptoms.join(', ')}</dd>
          </div>
        )}
        {request.description && (
          <div>
            <dt>Description</dt>
            <dd>{request.description}</dd>
          </div>
        )}
        {request.addressText && (
          <div>
            <dt>Location</dt>
            <dd>{request.addressText}</dd>
          </div>
        )}
        {selectedClinicId && (
          <div>
            <dt>Selected clinic ID</dt>
            <dd className="appointment-card__id">{selectedClinicId}</dd>
          </div>
        )}
        {request.cancellationReason && (
          <div>
            <dt>Cancellation reason</dt>
            <dd>{request.cancellationReason}</dd>
          </div>
        )}
        <div>
          <dt>Submitted</dt>
          <dd>
            {formatAppointmentDate(request.createdAt)}, {formatAppointmentTime(request.createdAt)}
          </dd>
        </div>
        <div>
          <dt>Last updated</dt>
          <dd>
            {formatAppointmentDate(request.updatedAt)}, {formatAppointmentTime(request.updatedAt)}
          </dd>
        </div>
      </dl>

      <p className="emergency-notice">
        This urgency level is your own assessment, not a veterinary diagnosis. It does not
        replace examination, diagnosis or treatment by a qualified veterinarian.
      </p>

      <ConfirmDialog
        isOpen={isCancelDialogOpen}
        title="Cancel emergency request?"
        message="This will cancel the emergency request. If a clinic has already been notified, contact them directly if needed."
        confirmLabel="Cancel Request"
        cancelLabel="Keep Request"
        processingLabel="Cancelling..."
        isProcessing={isCancelling}
        error={cancelError}
        onConfirm={handleCancelConfirm}
        onCancel={handleCancelDismiss}
      >
        <div className="form-field">
          <label htmlFor="emergency-cancellation-reason">Cancellation reason</label>
          <textarea
            id="emergency-cancellation-reason"
            rows={3}
            value={cancellationReason}
            onChange={(e) => setCancellationReason(e.target.value)}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
