import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { veterinarianService } from '../../services/veterinarianService';
import { appointmentService } from '../../services/appointmentService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { AppointmentStatusBadge } from '../../components/appointments/AppointmentStatusBadge';
import { formatServiceLabel } from '../../utils/appointmentLabels';
import { formatAppointmentDate, formatAppointmentTime } from '../../utils/appointmentDate';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to access this clinic or patient.',
    404: 'Clinic or patient information was not found.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load appointments right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

export function PatientAppointmentsPage() {
  const { petId } = useParams();

  const [clinics, setClinics] = useState([]);
  const [selectedClinicId, setSelectedClinicId] = useState('');
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadClinicsAndAppointments = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const myClinics = await veterinarianService.getMyClinics();
      const activeClinics = Array.isArray(myClinics) ? myClinics : [];
      setClinics(activeClinics);

      if (activeClinics.length === 0) {
        setAppointments([]);
        return;
      }

      const nextClinicId = selectedClinicId || activeClinics[0].clinicId;
      setSelectedClinicId(nextClinicId);

      const result = await appointmentService.getClinicAppointments(nextClinicId, { petId });
      setAppointments(Array.isArray(result) ? result : []);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadClinicsAndAppointments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [petId]);

  const handleSelectClinic = async (clinicId) => {
    setSelectedClinicId(clinicId);
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await appointmentService.getClinicAppointments(clinicId, { petId });
      setAppointments(Array.isArray(result) ? result : []);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading appointments..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadClinicsAndAppointments}
      />
    );
  }

  return (
    <div className="patient-appointments-page">
      <div className="veterinarian-dashboard__header">
        <div>
          <h2>Patient Appointments</h2>
          <p>Pet ID: {petId}</p>
        </div>
      </div>

      {clinics.length === 0 ? (
        <EmptyState
          title="No clinic association"
          message="Join a clinic to view appointments for this patient."
        />
      ) : (
        <>
          {clinics.length > 1 && (
            <div className="form-field">
              <label htmlFor="patient-appointments-clinic">Clinic</label>
              <select
                id="patient-appointments-clinic"
                value={selectedClinicId}
                onChange={(e) => handleSelectClinic(e.target.value)}
              >
                {clinics.map((clinic) => (
                  <option key={clinic.clinicId} value={clinic.clinicId}>
                    {clinic.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {appointments.length === 0 ? (
            <EmptyState
              title="No appointments found"
              message="This patient has no appointments at this clinic."
            />
          ) : (
            <ul className="appointment-list">
              {appointments.map((appointment) => (
                <li key={appointment.appointmentId} className="appointment-card">
                  <article aria-labelledby={`${appointment.appointmentId}-service`}>
                    <div className="appointment-card__header">
                      <span id={`${appointment.appointmentId}-service`} className="appointment-card__service">
                        {formatServiceLabel(appointment.service)}
                      </span>
                      <AppointmentStatusBadge status={appointment.status} />
                    </div>
                    <dl className="appointment-card__meta">
                      <div>
                        <dt>Owner</dt>
                        <dd>
                          {[appointment.ownerSnapshot?.firstName, appointment.ownerSnapshot?.lastName]
                            .filter(Boolean)
                            .join(' ') || 'Not provided'}
                        </dd>
                      </div>
                      <div>
                        <dt>Date</dt>
                        <dd>{formatAppointmentDate(appointment.scheduledStart, appointment.timezone)}</dd>
                      </div>
                      <div>
                        <dt>Time</dt>
                        <dd>{formatAppointmentTime(appointment.scheduledStart, appointment.timezone)}</dd>
                      </div>
                      <div>
                        <dt>Appointment ID</dt>
                        <dd className="appointment-card__id">{appointment.appointmentId}</dd>
                      </div>
                    </dl>
                  </article>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <Link to={`/veterinarian/patients/${petId}`} className="medical-record-form__back-link">
        Back to patient ledger
      </Link>
    </div>
  );
}
