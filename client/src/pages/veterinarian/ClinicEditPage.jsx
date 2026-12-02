import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { clinicService } from '../../services/clinicService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { ClinicForm } from '../../components/veterinarian/ClinicForm';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Please review the highlighted fields.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot manage this clinic.',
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

export function ClinicEditPage() {
  const { clinicId } = useParams();
  const navigate = useNavigate();

  const [clinic, setClinic] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const loadClinic = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await clinicService.getClinicForManagement(clinicId);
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

  const handleSubmit = async (payload) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await clinicService.updateClinic(clinicId, payload);
      navigate('/veterinarian/profile', { state: { clinicUpdated: true } });
    } catch (error) {
      setSubmitError(friendlyErrorFor(error));
    } finally {
      setIsSubmitting(false);
    }
  };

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
    <div className="add-pet-page">
      <div className="add-pet-page__header">
        <Link to="/veterinarian/profile" className="pet-form__back-link">
          Back to Profile
        </Link>
        <h2>Edit Clinic</h2>
        <p>Update this clinic's details and location.</p>
      </div>

      <ClinicForm
        initialValues={clinic}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        submitLabel="Save Changes"
        error={submitError}
        onCancel={() => navigate('/veterinarian/profile')}
      />
    </div>
  );
}
