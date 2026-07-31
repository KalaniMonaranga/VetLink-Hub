import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminAdoptionService } from '../../../services/adminAdoptionService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { AdminDetailSection } from '../../../components/admin/AdminDetailSection';
import { SUPPORTED_SPECIES_LABELS } from '../../../config/marketplaceConstants';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Unable to process this action.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot moderate this listing.',
    404: 'This adoption listing was not found.',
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

export function AdminAdoptionListingDetailsPage() {
  const { adoptionListingId } = useParams();

  const [listing, setListing] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [isSuspendDialogOpen, setIsSuspendDialogOpen] = useState(false);
  const [moderationReason, setModerationReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const loadListing = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminAdoptionService.getAdoptionListing(adoptionListingId);
      setListing(result);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadListing();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adoptionListingId]);

  const handleSuspendConfirm = async () => {
    if (isProcessing) return;
    if (!moderationReason.trim()) {
      setActionError({ message: 'A moderation reason is required.' });
      return;
    }
    setIsProcessing(true);
    setActionError(null);
    try {
      const updated = await adminAdoptionService.suspendAdoptionListing(adoptionListingId, moderationReason.trim());
      setListing(updated);
      setSuccessMessage('Adoption listing closed successfully.');
      setIsSuspendDialogOpen(false);
    } catch (error) {
      setActionError(friendlyErrorFor(error));
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading adoption listing..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadListing}
      />
    );
  }

  return (
    <div className="admin-page">
      <Link to="/admin/adoptions/listings" className="pet-form__back-link">
        Back to Adoption Listings
      </Link>

      {successMessage && (
        <p className="form-success" role="status">
          {successMessage}
        </p>
      )}

      <header className="admin-page-header">
        <div>
          <h2>{listing.petName}</h2>
          <p className="admin-page__id">{listing.adoptionListingId}</p>
        </div>
        <StatusBadge status={listing.status} />
      </header>

      <AdminDetailSection
        title="Listing Information"
        fields={[
          { label: 'Species', value: SUPPORTED_SPECIES_LABELS[listing.species] || listing.species },
          { label: 'Breed', value: listing.breed },
          {
            label: 'Adoption Fee',
            value: listing.adoptionFee ? `${listing.adoptionFee.currency} ${listing.adoptionFee.amount}` : null,
          },
          { label: 'City', value: listing.location?.city },
        ]}
      />

      <AdminDetailSection title="Description" fields={[{ label: 'Description', value: listing.description }]} />

      {listing.status !== 'adopted' && listing.status !== 'closed' && (
        <div className="pet-form__actions">
          <button type="button" className="btn btn--danger" onClick={() => setIsSuspendDialogOpen(true)}>
            Close Listing
          </button>
        </div>
      )}

      <ConfirmDialog
        isOpen={isSuspendDialogOpen}
        title="Close adoption listing?"
        message="This will close the listing and remove it from the marketplace."
        confirmLabel="Close Listing"
        isProcessing={isProcessing}
        error={actionError}
        onConfirm={handleSuspendConfirm}
        onCancel={() => {
          if (!isProcessing) setIsSuspendDialogOpen(false);
        }}
      >
        <div className="form-field">
          <label htmlFor="adoption-listing-moderation-reason">Moderation reason</label>
          <textarea
            id="adoption-listing-moderation-reason"
            rows={3}
            value={moderationReason}
            onChange={(e) => setModerationReason(e.target.value)}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
