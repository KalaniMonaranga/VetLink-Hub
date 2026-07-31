import { Link } from 'react-router-dom';
import { EmergencyStatusBadge } from './EmergencyStatusBadge';
import { formatUrgencyLabel, findSelectedClinicId } from '../../utils/emergencyLabels';
import { formatAppointmentDate, formatAppointmentTime } from '../../utils/appointmentDate';

export function EmergencyRequestCard({ request }) {
  const selectedClinicId = findSelectedClinicId(request);

  return (
    <li className="emergency-request-card">
      <article aria-labelledby={`${request.emergencyRequestId}-title`}>
        <div className="emergency-request-card__header">
          <span id={`${request.emergencyRequestId}-title`} className="emergency-request-card__pet">
            {request.petSnapshot?.name || 'Not provided'}
          </span>
          <EmergencyStatusBadge status={request.status} />
        </div>

        <dl className="appointment-card__meta">
          <div>
            <dt>Urgency</dt>
            <dd>{formatUrgencyLabel(request.ownerReportedUrgency)}</dd>
          </div>
          <div>
            <dt>Created</dt>
            <dd>
              {formatAppointmentDate(request.createdAt)}, {formatAppointmentTime(request.createdAt)}
            </dd>
          </div>
          {selectedClinicId && (
            <div>
              <dt>Selected clinic ID</dt>
              <dd className="appointment-card__id">{selectedClinicId}</dd>
            </div>
          )}
          <div>
            <dt>Request ID</dt>
            <dd className="appointment-card__id">{request.emergencyRequestId}</dd>
          </div>
        </dl>

        <div className="appointment-card__actions">
          <Link to={`/owner/emergencies/${request.emergencyRequestId}`} className="btn btn--secondary">
            View Details
          </Link>
        </div>
      </article>
    </li>
  );
}
