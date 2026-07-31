import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { petService } from '../../services/petService';
import { PetForm } from '../../components/pets/PetForm';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';

function friendlyErrorFor(error) {
  if (!error) return null;

  const messages = {
    400: 'Please review the pet information and try again.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to edit this pet.',
    404: 'Pet not found or you do not have access to this pet.',
    409: 'A pet with this microchip number already exists.',
    429: 'Too many requests. Please wait and try again.',
  };

  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to update the pet right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

export function EditPetPage() {
  const { petId } = useParams();
  const navigate = useNavigate();

  const [pet, setPet] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const loadPet = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await petService.getPet(petId);
      setPet(result);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPet();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [petId]);

  const handleUpdate = async (formData) => {
    if (isSubmitting) return;

    const payload = {
      name: formData.name,
      species: formData.species,
      sex: formData.sex,
      breed: formData.breed,
      colour: formData.colour,
      microchipNumber: formData.microchipNumber,
      ownerReportedAllergies: formData.ownerReportedAllergies,
      ownerReportedConditions: formData.ownerReportedConditions,
    };

    if (formData.dateOfBirth) {
      payload.dateOfBirth = formData.dateOfBirth;
    }

    if (formData.weight) {
      payload.weight = {
        value: Number(formData.weight.value),
        unit: formData.weight.unit,
      };
    }

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const updatedPet = await petService.updatePet(petId, payload);
      navigate(`/owner/pets/${updatedPet.petId}`, {
        replace: true,
        state: { petUpdated: true },
      });
    } catch (error) {
      setSubmitError(friendlyErrorFor(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    navigate(`/owner/pets/${petId}`);
  };

  if (isLoading) {
    return <AppLoader label="Loading pet details..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadPet}
      />
    );
  }

  return (
    <div className="edit-pet-page">
      <Link to={`/owner/pets/${petId}`} className="pet-form__back-link edit-pet-page__back-link">
        Back to Pet Passport
      </Link>

      <div className="edit-pet-page__header">
        <h2>Edit Pet</h2>
        <p>Update {pet.name || 'your pet'}&apos;s information.</p>

        <dl className="edit-pet-page__identity">
          <div>
            <dt>Pet ID</dt>
            <dd>{pet.petId}</dd>
          </div>
          {pet.passportCode && (
            <div>
              <dt>Passport code</dt>
              <dd>{pet.passportCode}</dd>
            </div>
          )}
        </dl>
      </div>

      <PetForm
        mode="edit"
        initialValues={pet}
        onSubmit={handleUpdate}
        isSubmitting={isSubmitting}
        submitLabel="Save Changes"
        error={submitError}
        onCancel={handleCancel}
      />
    </div>
  );
}
