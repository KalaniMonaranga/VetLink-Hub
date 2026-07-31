import { Link } from 'react-router-dom';
import { AppointmentStatusBadge } from './AppointmentStatusBadge';
import { formatServiceLabel } from '../../utils/appointmentLabels';
import { formatAppointmentDate, formatAppointmentTime } from '../../utils/appointmentDate';

const RESCHEDULABLE_STATUSES = ['requested', 'confirmed'];
const CANCELLABLE_STATUSES = ['requested', 'confirmed'];

export function AppointmentCard({ appointment }) {
  const canReschedule = RESCHEDULABLE_STATUSES.includes(appointment.status);
  const canCancel = CANCELLABLE_STATUSES.includes(appointment.status);

  return (
    <li className="appointment-card">
      <article aria-labelledby={`${appointment.appointmentId}-service`}>
        <div className="appointment-card__header">
          <span id={`${appointment.appointmentId}-service`} className="appointment-card__service">
            {formatServiceLabel(appointment.service)}
          </span>
          <AppointmentStatusBadge status={appointment.status} />
        </div>

        <dl className="appointment-card__meta">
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
            <dt>Date</dt>
            <dd>{formatAppointmentDate(appointment.scheduledStart, appointment.timezone)}</dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd>{formatAppointmentTime(appointment.scheduledStart, appointment.timezone)}</dd>
          </div>
          {appointment.appointmentId && (
            <div>
              <dt>Appointment ID</dt>
              <dd className="appointment-card__id">{appointment.appointmentId}</dd>
            </div>
          )}
        </dl>

        <div className="appointment-card__actions">
          <Link to={`/owner/appointments/${appointment.appointmentId}`} className="btn btn--secondary">
            View Details
          </Link>
          {canReschedule && (
            <Link
              to={`/owner/appointments/${appointment.appointmentId}/reschedule`}
              className="btn btn--secondary"
            >
              Reschedule
            </Link>
          )}
          {canCancel && (
            <Link
              to={`/owner/appointments/${appointment.appointmentId}`}
              className="btn btn--secondary"
            >
              Cancel
            </Link>
          )}
        </div>
      </article>
    </li>
  );
}
