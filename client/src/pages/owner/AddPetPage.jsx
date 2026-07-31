import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { petService } from '../../services/petService';
import { PetForm } from '../../components/pets/PetForm';

function friendlyErrorFor(error) {
  if (!error) return null;

  if (error.status === 409) {
    return { ...error, message: 'A pet with this microchip number already exists.' };
  }
  if (error.status === 401) {
    return { ...error, message: 'Your session has expired. Please log in again.' };
  }
  if (error.status === 403) {
    return { ...error, message: 'Your account is not permitted to perform this action.' };
  }
  if (error.status === 429) {
    return { ...error, message: 'Too many attempts. Please wait a moment and try again.' };
  }
  if (error.status === 400) {
    return { ...error, message: error.message || 'Please check the highlighted fields.' };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Something went wrong on our end. Please try again.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }

  return error;
}

export function AddPetPage() {
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreate = async (payload) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const createdPet = await petService.createPet(payload);
      navigate(`/owner/pets/${createdPet.petId}`, {
        replace: true,
        state: { petCreated: true },
      });
    } catch (error) {
      setSubmitError(friendlyErrorFor(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    navigate('/owner/pets');
  };

  return (
    <div className="add-pet-page">
      <div className="add-pet-page__header">
        <Link to="/owner/pets" className="pet-form__back-link">
          Back to My Pets
        </Link>
        <h2>Add Pet</h2>
        <p>Create a digital Pet Passport for your pet.</p>
      </div>

      <PetForm
        mode="create"
        onSubmit={handleCreate}
        isSubmitting={isSubmitting}
        submitLabel="Add Pet"
        error={submitError}
        onCancel={handleCancel}
      />
    </div>
  );
}
