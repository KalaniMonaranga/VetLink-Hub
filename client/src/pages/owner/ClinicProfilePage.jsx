import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { clinicService } from '../../services/clinicService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    404: 'This clinic was not found.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Something went wrong on our end. Please try again.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

export function ClinicProfilePage() {
  const { clinicId } = useParams();
  const [clinic, setClinic] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadClinic = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await clinicService.getPublicClinic(clinicId);
      setClinic(result);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadClinic();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clinicId]);

  if (isLoading) {
    return <AppLoader label="Loading clinic..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadClinic}
      />
    );
  }

  return (
    <div className="clinic-profile-page">
      <Link to="/owner/clinics/nearby" className="pet-form__back-link">
        Back to Nearby Clinics
      </Link>

      <div className="owner-emergency-page__header">
        <h2>{clinic.name}</h2>
        <p>{clinic.description}</p>
        <Link
          to={`/owner/appointments/new?clinicId=${encodeURIComponent(clinic.clinicId)}`}
          className="btn btn--primary"
        >
          Book Appointment
        </Link>
      </div>

      <dl className="clinic-profile-page__meta">
        {(clinic.address?.city || clinic.address?.district) && (
          <div>
            <dt>Address</dt>
            <dd>
              {[
                clinic.address?.addressLine1,
                clinic.address?.city,
                clinic.address?.district,
                clinic.address?.country,
              ]
                .filter(Boolean)
                .join(', ')}
            </dd>
          </div>
        )}
        <div>
          <dt>Operational status</dt>
          <dd>{clinic.operationalStatus || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Capacity status</dt>
          <dd>{clinic.capacityStatus || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Emergency care</dt>
          <dd>{clinic.emergencyAvailable ? 'Available' : 'Not available'}</dd>
        </div>
        <div>
          <dt>24-Hour clinic</dt>
          <dd>{clinic.is24Hours ? 'Yes' : 'No'}</dd>
        </div>
        {clinic.phone && (
          <div>
            <dt>Phone</dt>
            <dd>{clinic.phone}</dd>
          </div>
        )}
        {clinic.email && (
          <div>
            <dt>Email</dt>
            <dd>{clinic.email}</dd>
          </div>
        )}
        {clinic.supportedSpecies?.length > 0 && (
          <div>
            <dt>Supported species</dt>
            <dd>{clinic.supportedSpecies.join(', ')}</dd>
          </div>
        )}
        {clinic.services?.length > 0 && (
          <div>
            <dt>Services</dt>
            <dd>{clinic.services.join(', ')}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}
