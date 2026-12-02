import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { clinicService } from '../../services/clinicService';
import { ClinicForm } from '../../components/veterinarian/ClinicForm';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Please review the highlighted fields.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot register a clinic.',
    409: 'A clinic with this registration number already exists.',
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

export function ClinicRegistrationPage() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const handleSubmit = async (payload) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await clinicService.createClinic(payload);
      navigate('/veterinarian/profile', { state: { clinicCreated: true } });
    } catch (error) {
      setSubmitError(friendlyErrorFor(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="add-pet-page">
      <div className="add-pet-page__header">
        <Link to="/veterinarian/profile" className="pet-form__back-link">
          Back to Profile
        </Link>
        <h2>Register Clinic</h2>
        <p>Register a new clinic. It will require administrator approval before appearing publicly.</p>
      </div>

      <ClinicForm
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        submitLabel="Register Clinic"
        error={submitError}
        onCancel={() => navigate('/veterinarian/profile')}
      />
    </div>
  );
}
