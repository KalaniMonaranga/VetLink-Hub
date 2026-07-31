import { formatServiceLabel } from '../../utils/appointmentLabels';
import { formatAppointmentDate, formatAppointmentTime, timezoneLabel } from '../../utils/appointmentDate';

export function AppointmentReview({ pet, clinic, service, slot, reason }) {
  return (
    <fieldset className="appointment-booking-step">
      <legend>Review and Confirm</legend>

      <dl className="appointment-review">
        <div>
          <dt>Pet</dt>
          <dd>{pet?.name || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Clinic</dt>
          <dd>{clinic?.name || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Service</dt>
          <dd>{formatServiceLabel(service)}</dd>
        </div>
        <div>
          <dt>Date</dt>
          <dd>{slot ? formatAppointmentDate(slot.startAt) : 'Not provided'}</dd>
        </div>
        <div>
          <dt>Time</dt>
          <dd>
            {slot ? formatAppointmentTime(slot.startAt) : 'Not provided'} ({timezoneLabel()})
          </dd>
        </div>
        {slot?.veterinarianId && (
          <div>
            <dt>Veterinarian</dt>
            <dd>{slot.veterinarianId}</dd>
          </div>
        )}
        {reason && (
          <div>
            <dt>Visit reason</dt>
            <dd>{reason}</dd>
          </div>
        )}
      </dl>

      <p className="pet-form__notice">
        Submitting this request does not guarantee the appointment. The clinic will confirm,
        reject or reschedule your request.
      </p>
    </fieldset>
  );
}
