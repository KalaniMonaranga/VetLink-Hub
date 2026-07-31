import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { petService } from '../../services/petService';
import { PetCard } from '../../components/pets/PetCard';
import { PetListSkeleton } from '../../components/pets/PetListSkeleton';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

export function PetListPage() {
  const [pets, setPets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [petPendingDeletion, setPetPendingDeletion] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const loadPets = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await petService.getPets();
      setPets(Array.isArray(result) ? result : []);
    } catch (error) {
      setLoadError(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPets();
  }, []);

  const handleDeleteRequest = (pet) => {
    setPetPendingDeletion(pet);
    setDeleteError(null);
  };

  const handleDeleteCancel = () => {
    if (isDeleting) return;
    setPetPendingDeletion(null);
    setDeleteError(null);
  };

  const handleDeleteConfirm = async () => {
    if (isDeleting || !petPendingDeletion) return;

    setIsDeleting(true);
    setDeleteError(null);
    try {
      await petService.deletePet(petPendingDeletion.petId);
      setPets((prev) => prev.filter((pet) => pet.petId !== petPendingDeletion.petId));
      setSuccessMessage(`${petPendingDeletion.name || 'Pet'} was removed from your pet list.`);
      setPetPendingDeletion(null);
    } catch (error) {
      setDeleteError(error);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="pet-list-page">
      <div className="pet-list-page__header">
        <div>
          <h2>My Pets</h2>
          <p>Manage your pets and their digital Pet Passports.</p>
        </div>
        <Link to="/owner/pets/new" className="btn btn--primary">
          Add Pet
        </Link>
      </div>

      {successMessage && (
        <p className="form-success" role="status">
          {successMessage}
        </p>
      )}

      {isLoading && <PetListSkeleton />}

      {!isLoading && loadError && (
        <ErrorMessage
          message={loadError.message}
          details={loadError.details}
          requestId={loadError.requestId}
          onRetry={loadPets}
        />
      )}

      {!isLoading && !loadError && pets.length === 0 && (
        <EmptyState
          title="No pets added yet"
          message="Add your first pet to create a digital Pet Passport."
          actionLabel="Add Pet"
          actionTo="/owner/pets/new"
        />
      )}

      {!isLoading && !loadError && pets.length > 0 && (
        <section className="pet-grid" aria-label="Your pets">
          {pets.map((pet) => (
            <PetCard key={pet.petId} pet={pet} onDeleteRequest={handleDeleteRequest} />
          ))}
        </section>
      )}

      <ConfirmDialog
        isOpen={Boolean(petPendingDeletion)}
        title="Delete pet?"
        message={`This will remove ${
          petPendingDeletion?.name || 'this pet'
        } from your active pet list. Existing retained records may remain available according to system rules.`}
        confirmLabel="Delete Pet"
        cancelLabel="Cancel"
        isProcessing={isDeleting}
        error={deleteError}
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteCancel}
      />
    </div>
  );
}
