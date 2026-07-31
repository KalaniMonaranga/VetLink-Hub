import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { petService } from '../../services/petService';
import { emergencyRequestService } from '../../services/emergencyRequestService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { EmergencyPetSelector } from '../../components/emergency/EmergencyPetSelector';
import { EmergencySymptomForm } from '../../components/emergency/EmergencySymptomForm';
import { EmergencyLocationForm } from '../../components/emergency/EmergencyLocationForm';
import { EmergencyRequestReview } from '../../components/emergency/EmergencyRequestReview';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Please review the emergency information and try again.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to access this emergency request.',
    404: 'Emergency request, pet or clinic information was not found.',
    409: 'The emergency request conflicts with an existing active request or clinic selection. Refresh and try again.',
    422: 'The emergency information could not be processed. Review the answers and try again.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to process the emergency request right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

function isValidLatitude(value) {
  const num = Number(value);
  return value !== '' && !Number.isNaN(num) && num >= -90 && num <= 90;
}

function isValidLongitude(value) {
  const num = Number(value);
  return value !== '' && !Number.isNaN(num) && num >= -180 && num <= 180;
}

export function EmergencyTriagePage() {
  const navigate = useNavigate();

  const [pets, setPets] = useState([]);
  const [isLoadingPets, setIsLoadingPets] = useState(true);
  const [petsError, setPetsError] = useState(null);

  const [selectedPetId, setSelectedPetId] = useState('');
  const [urgency, setUrgency] = useState('');
  const [symptoms, setSymptoms] = useState([]);
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState({ latitude: '', longitude: '', addressText: '' });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const submissionInFlight = useRef(false);

  const loadPets = async () => {
    setIsLoadingPets(true);
    setPetsError(null);
    try {
      const result = await petService.getPets();
      setPets(Array.isArray(result) ? result : []);
    } catch (error) {
      setPetsError(friendlyErrorFor(error));
    } finally {
      setIsLoadingPets(false);
    }
  };

  useEffect(() => {
    loadPets();
  }, []);

  const selectedPet = pets.find((pet) => pet.petId === selectedPetId) || null;

  const canReview =
    Boolean(selectedPetId) &&
    Boolean(urgency) &&
    isValidLatitude(location.latitude) &&
    isValidLongitude(location.longitude);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submissionInFlight.current || !canReview) return;

    submissionInFlight.current = true;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const payload = {
        latitude: Number(location.latitude),
        longitude: Number(location.longitude),
        ownerReportedUrgency: urgency,
        symptoms,
      };

      if (location.addressText.trim()) {
        payload.addressText = location.addressText.trim();
      }
      if (description.trim()) {
        payload.description = description.trim();
      }

      const created = await emergencyRequestService.createEmergencyRequest(selectedPetId, payload);
      navigate(`/owner/emergency/clinics/${created.emergencyRequestId}`, {
        state: { emergencyCreated: true },
      });
    } catch (error) {
      setSubmitError(friendlyErrorFor(error));
    } finally {
      setIsSubmitting(false);
      submissionInFlight.current = false;
    }
  };

  if (isLoadingPets) {
    return <AppLoader label="Loading your pets..." />;
  }

  if (petsError) {
    return (
      <ErrorMessage
        message={petsError.message}
        details={petsError.details}
        requestId={petsError.requestId}
        onRetry={loadPets}
      />
    );
  }

  return (
    <div className="emergency-triage-page">
      <Link to="/owner/emergency" className="pet-form__back-link">
        Back to Emergency Assistance
      </Link>

      <div className="owner-emergency-page__header">
        <h2>Emergency Request</h2>
        <p>Tell us about your pet's symptoms and location so we can find nearby emergency clinics.</p>
      </div>

      {pets.length === 0 ? (
        <EmptyState
          title="No pets are available"
          message="Add a pet before starting an emergency request."
          actionLabel="Add Pet"
          actionTo="/owner/pets/new"
        />
      ) : (
        <form className="emergency-triage-form" onSubmit={handleSubmit} noValidate>
          <EmergencyPetSelector pets={pets} selectedPetId={selectedPetId} onSelect={setSelectedPetId} />

          <EmergencySymptomForm
            urgency={urgency}
            onUrgencyChange={setUrgency}
            symptoms={symptoms}
            onSymptomsChange={setSymptoms}
            description={description}
            onDescriptionChange={setDescription}
          />

          <EmergencyLocationForm location={location} onLocationChange={setLocation} />

          {selectedPet && urgency && isValidLatitude(location.latitude) && isValidLongitude(location.longitude) && (
            <EmergencyRequestReview
              pet={selectedPet}
              urgency={urgency}
              symptoms={symptoms}
              description={description.trim()}
              location={location}
            />
          )}

          {submitError && (
            <ErrorMessage
              message={submitError.message}
              details={submitError.details}
              requestId={submitError.requestId}
            />
          )}

          {canReview && (
            <div className="appointment-booking-form__actions">
              <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
                {isSubmitting ? 'Submitting...' : 'Submit Emergency Request'}
              </button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
