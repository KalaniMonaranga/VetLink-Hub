import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { appointmentService } from '../../services/appointmentService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { AvailableSlotList } from '../../components/appointments/AvailableSlotList';
import { formatServiceLabel } from '../../utils/appointmentLabels';
import { formatAppointmentDate, formatAppointmentTime, timezoneLabel } from '../../utils/appointmentDate';

const RESCHEDULABLE_STATUSES = ['requested', 'confirmed'];
const MAX_REASON_LENGTH = 500;

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Please review the appointment information and try again.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to access this appointment.',
    404: 'Appointment, clinic or availability information was not found.',
    409: 'The selected appointment time is no longer available. Please choose another time.',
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

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export function RescheduleAppointmentPage() {
  const { appointmentId } = useParams();
  const navigate = useNavigate();

  const [appointment, setAppointment] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [selectedDate, setSelectedDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [isSlotsLoading, setIsSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [reason, setReason] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const submissionInFlight = useRef(false);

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

  const handleSelectDate = async (date) => {
    setSelectedDate(date);
    setSelectedSlot(null);
    setSlots([]);
    setSlotsError(null);

    if (!date || !appointment) return;

    setIsSlotsLoading(true);
    try {
      const result = await appointmentService.getClinicAvailability(appointment.clinicSnapshot.clinicId, {
        startDate: date,
        endDate: date,
        service: appointment.service,
        veterinarianId: appointment.veterinarianSnapshot?.veterinarianId,
      });
      setSlots(Array.isArray(result?.slots) ? result.slots : []);
    } catch (error) {
      setSlotsError(friendlyErrorFor(error));
    } finally {
      setIsSlotsLoading(false);
    }
  };

  const refreshAvailability = async () => {
    if (!selectedDate) return;
    await handleSelectDate(selectedDate);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submissionInFlight.current || !selectedSlot) return;
    if (!reason.trim()) {
      setSubmitError({ message: 'A reason is required for rescheduling.' });
      return;
    }

    submissionInFlight.current = true;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const updated = await appointmentService.rescheduleAppointment(appointmentId, {
        scheduledStart: selectedSlot.startAt,
        reason: reason.trim(),
      });
      navigate(`/owner/appointments/${updated.appointmentId}`, {
        state: { appointmentRescheduled: true },
      });
    } catch (error) {
      const normalized = friendlyErrorFor(error);
      setSubmitError(normalized);

      if (error.status === 409) {
        setSelectedSlot(null);
        await refreshAvailability();
      }
    } finally {
      setIsSubmitting(false);
      submissionInFlight.current = false;
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading appointment..." />;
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

  if (!RESCHEDULABLE_STATUSES.includes(appointment.status)) {
    return (
      <div className="reschedule-appointment-page">
        <Link to={`/owner/appointments/${appointmentId}`} className="pet-form__back-link">
          Back to Appointment
        </Link>
        <p>This appointment can no longer be rescheduled.</p>
      </div>
    );
  }

  return (
    <div className="reschedule-appointment-page">
      <Link to={`/owner/appointments/${appointmentId}`} className="pet-form__back-link">
        Back to Appointment
      </Link>

      <header>
        <h2>Reschedule Appointment</h2>
        <p>
          {formatServiceLabel(appointment.service)} at {appointment.clinicSnapshot?.name || 'clinic'}
        </p>
        <p className="pet-form__notice">
          Current time: {formatAppointmentDate(appointment.scheduledStart, appointment.timezone)},{' '}
          {formatAppointmentTime(appointment.scheduledStart, appointment.timezone)} ({timezoneLabel()})
        </p>
      </header>

      <form className="appointment-booking-form" onSubmit={handleSubmit} noValidate>
        <fieldset className="appointment-booking-step">
          <legend>Select New Date and Time</legend>

          <div className="form-field">
            <label htmlFor="reschedule-date">Date</label>
            <input
              id="reschedule-date"
              type="date"
              min={todayIsoDate()}
              value={selectedDate}
              onChange={(e) => handleSelectDate(e.target.value)}
            />
          </div>

          {selectedDate && (
            <>
              {isSlotsLoading && <p>Loading available times...</p>}
              {!isSlotsLoading && slotsError && (
                <ErrorMessage
                  message={slotsError.message}
                  details={slotsError.details}
                  requestId={slotsError.requestId}
                />
              )}
              {!isSlotsLoading && !slotsError && (
                <AvailableSlotList slots={slots} selectedSlot={selectedSlot} onSelect={setSelectedSlot} />
              )}
            </>
          )}
        </fieldset>

        {selectedSlot && (
          <fieldset className="appointment-booking-step">
            <legend>Reason for Rescheduling</legend>
            <div className="form-field">
              <label htmlFor="reschedule-reason">Reason</label>
              <textarea
                id="reschedule-reason"
                rows={3}
                value={reason}
                maxLength={MAX_REASON_LENGTH}
                onChange={(e) => setReason(e.target.value)}
                required
              />
            </div>
          </fieldset>
        )}

        {submitError && (
          <ErrorMessage
            message={submitError.message}
            details={submitError.details}
            requestId={submitError.requestId}
          />
        )}

        {selectedSlot && (
          <div className="appointment-booking-form__actions">
            <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
              {isSubmitting ? 'Submitting...' : 'Confirm New Time'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
