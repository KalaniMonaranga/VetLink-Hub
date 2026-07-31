import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { appointmentService } from '../../services/appointmentService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { AppointmentStatusBadge } from '../../components/appointments/AppointmentStatusBadge';
import { formatServiceLabel } from '../../utils/appointmentLabels';
import { formatAppointmentDate, formatAppointmentTime, timezoneLabel } from '../../utils/appointmentDate';

const RESCHEDULABLE_STATUSES = ['requested', 'confirmed'];
const CANCELLABLE_STATUSES = ['requested', 'confirmed'];

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Unable to load appointment information.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to access this appointment.',
    404: 'Appointment, clinic or availability information was not found.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to process the appointment right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

export function AppointmentDetailsPage() {
  const { appointmentId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [appointment, setAppointment] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [cancellationReason, setCancellationReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState(null);
  const cancellationInFlight = useRef(false);

  const loadAppointment = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await appointmentService.getAppointment(appointmentId);
      setAppointment(result);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAppointment();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointmentId]);

  useEffect(() => {
    if (location.state?.appointmentCreated) {
      setSuccessMessage('Appointment request submitted successfully.');
      navigate(location.pathname, { replace: true, state: {} });
    } else if (location.state?.appointmentRescheduled) {
      setSuccessMessage('Appointment rescheduled successfully.');
      navigate(location.pathname, { replace: true, state: {} });
    } else if (location.state?.appointmentCancelled) {
      setSuccessMessage('Appointment cancelled successfully.');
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
      const updated = await appointmentService.cancelAppointment(
        appointmentId,
        cancellationReason.trim()
      );
      setAppointment(updated);
      setIsCancelDialogOpen(false);
      setSuccessMessage('Appointment cancelled successfully.');
    } catch (error) {
      setCancelError(friendlyErrorFor(error));
    } finally {
      setIsCancelling(false);
      cancellationInFlight.current = false;
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading appointment details..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadAppointment}
      />
    );
  }

  const canReschedule = RESCHEDULABLE_STATUSES.includes(appointment.status);
  const canCancel = CANCELLABLE_STATUSES.includes(appointment.status);

  return (
    <div className="appointment-details-page">
      <Link to="/owner/appointments" className="pet-form__back-link">
        Back to Appointments
      </Link>

      {successMessage && (
        <p className="form-success" role="status">
          {successMessage}
        </p>
      )}

      <header className="appointment-details-page__header">
        <div className="appointment-details-page__title">
          <h2>{formatServiceLabel(appointment.service)}</h2>
          <AppointmentStatusBadge status={appointment.status} />
        </div>
        <p className="appointment-details-page__id">{appointment.appointmentId}</p>
      </header>

      <dl className="appointment-details-grid">
        <div>
          <dt>Pet</dt>
          <dd>{appointment.petSnapshot?.name || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Clinic</dt>
          <dd>{appointment.clinicSnapshot?.name || 'Not provided'}</dd>
        </div>
        {appointment.veterinarianSnapshot?.firstName && (
          <div>
            <dt>Veterinarian</dt>
            <dd>
              {appointment.veterinarianSnapshot.firstName} {appointment.veterinarianSnapshot.lastName}
            </dd>
          </div>
        )}
        <div>
          <dt>Scheduled start</dt>
          <dd>
            {formatAppointmentDate(appointment.scheduledStart, appointment.timezone)},{' '}
            {formatAppointmentTime(appointment.scheduledStart, appointment.timezone)} ({timezoneLabel()})
          </dd>
        </div>
        {appointment.scheduledEnd && (
          <div>
            <dt>Scheduled end</dt>
            <dd>{formatAppointmentTime(appointment.scheduledEnd, appointment.timezone)}</dd>
          </div>
        )}
        {appointment.ownerMessage && (
          <div>
            <dt>Visit reason</dt>
            <dd>{appointment.ownerMessage}</dd>
          </div>
        )}
        {appointment.rejectionReason && (
          <div>
            <dt>Rejection reason</dt>
            <dd>{appointment.rejectionReason}</dd>
          </div>
        )}
        {appointment.cancellationReason && (
          <div>
            <dt>Cancellation reason</dt>
            <dd>{appointment.cancellationReason}</dd>
          </div>
        )}
        <div>
          <dt>Requested</dt>
          <dd>{formatAppointmentDate(appointment.requestedAt || appointment.createdAt)}</dd>
        </div>
      </dl>

      <div className="appointment-actions">
        {canReschedule && (
          <Link
            to={`/owner/appointments/${appointment.appointmentId}/reschedule`}
            className="btn btn--secondary"
          >
            Reschedule
          </Link>
        )}
        {canCancel && (
          <button type="button" className="btn btn--danger" onClick={handleCancelRequest}>
            Cancel Appointment
          </button>
        )}
      </div>

      <ConfirmDialog
        isOpen={isCancelDialogOpen}
        title="Cancel appointment?"
        message="This will cancel the appointment. The clinic may need to be contacted separately if the appointment is very close to its scheduled time."
        confirmLabel="Cancel Appointment"
        cancelLabel="Keep Appointment"
        processingLabel="Cancelling..."
        isProcessing={isCancelling}
        error={cancelError}
        onConfirm={handleCancelConfirm}
        onCancel={handleCancelDismiss}
      >
        <div className="form-field">
          <label htmlFor="cancellation-reason">Cancellation reason</label>
          <textarea
            id="cancellation-reason"
            rows={3}
            value={cancellationReason}
            onChange={(e) => setCancellationReason(e.target.value)}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
