import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminAppointmentService } from '../../../services/adminAppointmentService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { AdminDetailSection } from '../../../components/admin/AdminDetailSection';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access appointment monitoring.',
    404: 'This appointment was not found.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load this appointment right now. Please try again later.' };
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

export function AdminAppointmentDetailsPage() {
  const { appointmentId } = useParams();

  const [appointment, setAppointment] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadAppointment = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminAppointmentService.getAppointment(appointmentId);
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

  return (
    <div className="admin-page">
      <Link to="/admin/appointments" className="pet-form__back-link">
        Back to Appointments
      </Link>

      <header className="admin-page-header">
        <div>
          <h2>{appointment.service}</h2>
          <p className="admin-page__id">{appointment.appointmentId}</p>
        </div>
        <StatusBadge status={appointment.status} />
      </header>

      <p className="pet-form__notice">
        Admin monitoring is read-only. Clinical information cannot be edited from this view.
      </p>

      <AdminDetailSection
        title="Appointment Information"
        fields={[
          { label: 'Pet', value: appointment.petSnapshot?.name },
          { label: 'Clinic', value: appointment.clinicSnapshot?.name },
          {
            label: 'Veterinarian',
            value: appointment.veterinarianSnapshot
              ? `${appointment.veterinarianSnapshot.firstName} ${appointment.veterinarianSnapshot.lastName}`
              : 'Not assigned',
          },
          { label: 'Scheduled Start', value: formatDateTime(appointment.scheduledStart) },
          { label: 'Scheduled End', value: formatDateTime(appointment.scheduledEnd) },
          { label: 'Requested At', value: formatDateTime(appointment.requestedAt) },
        ]}
      />

      {appointment.rejectionReason && (
        <AdminDetailSection
          title="Rejection Reason"
          fields={[{ label: 'Reason', value: appointment.rejectionReason }]}
        />
      )}

      {appointment.cancellationReason && (
        <AdminDetailSection
          title="Cancellation Reason"
          fields={[{ label: 'Reason', value: appointment.cancellationReason }]}
        />
      )}

      {Array.isArray(appointment.rescheduleHistory) && appointment.rescheduleHistory.length > 0 && (
        <AdminDetailSection title="Reschedule History">
          <ul className="admin-list">
            {appointment.rescheduleHistory.map((entry, index) => (
              <li key={`${entry.changedAt}-${index}`}>
                {formatDateTime(entry.previousStart)} &rarr; {formatDateTime(entry.newStart)}
                {entry.reason ? ` (${entry.reason})` : ''}
              </li>
            ))}
          </ul>
        </AdminDetailSection>
      )}
    </div>
  );
}
