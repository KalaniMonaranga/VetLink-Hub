import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { appointmentService } from '../../services/appointmentService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { AppointmentSummary } from '../../components/appointments/AppointmentSummary';
import { AppointmentList } from '../../components/appointments/AppointmentList';
import { useAppointmentRealtime } from '../../hooks/useAppointmentRealtime';

const FILTERS = [
  { key: 'upcoming', label: 'Upcoming', statuses: ['requested', 'confirmed'] },
  { key: 'pending', label: 'Pending', statuses: ['requested'] },
  { key: 'completed', label: 'Completed', statuses: ['completed'] },
  {
    key: 'cancelled',
    label: 'Cancelled',
    statuses: ['cancelled_by_owner', 'cancelled_by_clinic', 'rejected', 'no_show'],
  },
  { key: 'all', label: 'All', statuses: null },
];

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

export function OwnerAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [activeFilter, setActiveFilter] = useState('upcoming');

  const loadAppointments = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await appointmentService.getOwnerAppointments();
      setAppointments(Array.isArray(result) ? result : []);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAppointments();
  }, []);

  // A background refetch, not a full-page reload: live appointment events
  // (booked/confirmed/rescheduled/cancelled by the clinic) refresh this list
  // in place so the owner sees clinic-side actions without a manual reload.
  useAppointmentRealtime(
    useCallback(() => {
      loadAppointments();
    }, [])
  );

  const filteredAppointments = useMemo(() => {
    const filter = FILTERS.find((f) => f.key === activeFilter);
    if (!filter || !filter.statuses) return appointments;
    return appointments.filter((appointment) => filter.statuses.includes(appointment.status));
  }, [appointments, activeFilter]);

  if (isLoading) {
    return <AppLoader label="Loading appointments..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadAppointments}
      />
    );
  }

  return (
    <div className="owner-appointments-page">
      <div className="owner-appointments-page__header">
        <div>
          <h2>Appointments</h2>
          <p>View and manage appointments for your pets.</p>
        </div>
        <Link to="/owner/appointments/new" className="btn btn--primary">
          Book Appointment
        </Link>
      </div>

      {appointments.length === 0 ? (
        <EmptyState
          title="No appointments yet"
          message="Book an appointment for one of your pets when veterinary care is needed."
          actionLabel="Book Appointment"
          actionTo="/owner/appointments/new"
        />
      ) : (
        <>
          <AppointmentSummary appointments={appointments} />

          <div className="appointment-filter-tabs" role="tablist" aria-label="Filter appointments">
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

          {filteredAppointments.length > 0 ? (
            <AppointmentList appointments={filteredAppointments} />
          ) : (
            <EmptyState
              title="No appointments in this view"
              message="Try a different filter to see other appointments."
            />
          )}
        </>
      )}
    </div>
  );
}
