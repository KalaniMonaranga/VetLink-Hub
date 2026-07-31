import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { adoptionListingService } from '../../services/adoptionListingService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { AdoptionStatusBadge } from '../../components/marketplace/AdoptionStatusBadge';
import { SUPPORTED_SPECIES_LABELS } from '../../config/marketplaceConstants';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot manage this listing.',
    404: 'This adoption listing was not found.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load this listing right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

export function ProviderAdoptionListingDetailsPage() {
  const { adoptionListingId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [listing, setListing] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const [pendingAction, setPendingAction] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [actionError, setActionError] = useState(null);

  const loadListing = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adoptionListingService.getMyListing(adoptionListingId);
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

  useEffect(() => {
    if (location.state?.listingCreated) {
      setSuccessMessage('Adoption listing created successfully.');
      navigate(location.pathname, { replace: true, state: {} });
    } else if (location.state?.listingUpdated) {
      setSuccessMessage('Adoption listing updated successfully.');
      navigate(location.pathname, { replace: true, state: {} });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const requestAction = (action) => {
    setPendingAction(action);
    setActionError(null);
  };

  const dismissAction = () => {
    if (isProcessing) return;
    setPendingAction(null);
    setActionError(null);
  };

  const confirmAction = async () => {
    if (!pendingAction || isProcessing) return;
    setIsProcessing(true);
    setActionError(null);
    try {
      let updated;
      if (pendingAction === 'publish') updated = await adoptionListingService.publishListing(adoptionListingId);
      if (pendingAction === 'close') updated = await adoptionListingService.closeListing(adoptionListingId);
      if (pendingAction === 'mark-adopted') updated = await adoptionListingService.markAdopted(adoptionListingId);
      if (updated) setListing(updated);
      setPendingAction(null);
    } catch (error) {
      setActionError(friendlyErrorFor(error));
    } finally {
      setIsProcessing(false);
    }
  };

  const actionCopy = {
    publish: { title: 'Publish listing?', message: 'This pet will become visible in the adoption marketplace.' },
    close: { title: 'Close listing?', message: 'This listing will be closed and no longer accept applications.' },
    'mark-adopted': { title: 'Mark as adopted?', message: 'This pet will be marked as adopted.' },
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
    <div className="provider-listing-details-page">
      <Link to="/provider/adoptions" className="pet-form__back-link">
        Back to Adoption Listings
      </Link>

      {successMessage && (
        <p className="form-success" role="status">
          {successMessage}
        </p>
      )}

      <header className="provider-listing-details-page__header">
        <div>
          <h2>{listing.petName}</h2>
          <p className="provider-listing-details-page__id">{listing.adoptionListingId}</p>
        </div>
        <AdoptionStatusBadge status={listing.status} />
      </header>

      <dl className="appointment-details-grid">
        <div>
          <dt>Species</dt>
          <dd>{SUPPORTED_SPECIES_LABELS[listing.species] || listing.species}</dd>
        </div>
        <div>
          <dt>Breed</dt>
          <dd>{listing.breed || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Adoption fee</dt>
          <dd>
            {listing.adoptionFee?.currency} {listing.adoptionFee?.amount}
          </dd>
        </div>
        <div>
          <dt>Location</dt>
          <dd>
            {listing.location?.city}
            {listing.location?.district ? `, ${listing.location.district}` : ''}
          </dd>
        </div>
      </dl>

      <div className="provider-listing-details-page__description">
        <h3>Description</h3>
        <p>{listing.description}</p>
      </div>

      {listing.healthNotes && (
        <div className="provider-listing-details-page__description">
          <h3>Health notes</h3>
          <p>{listing.healthNotes}</p>
        </div>
      )}

      {listing.temperament && (
        <div className="provider-listing-details-page__description">
          <h3>Temperament</h3>
          <p>{listing.temperament}</p>
        </div>
      )}

      <div className="pet-form__actions">
        <Link to={`/provider/adoptions/${listing.adoptionListingId}/edit`} className="btn btn--secondary">
          Edit
        </Link>
        {listing.status === 'draft' && (
          <button type="button" className="btn btn--secondary" onClick={() => requestAction('publish')}>
            Publish
          </button>
        )}
        {(listing.status === 'published' || listing.status === 'reserved') && (
          <button type="button" className="btn btn--secondary" onClick={() => requestAction('mark-adopted')}>
            Mark Adopted
          </button>
        )}
        {listing.status !== 'adopted' && (
          <button type="button" className="btn btn--danger" onClick={() => requestAction('close')}>
            Close
          </button>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(pendingAction)}
        title={pendingAction ? actionCopy[pendingAction].title : ''}
        message={pendingAction ? actionCopy[pendingAction].message : ''}
        confirmLabel="Confirm"
        isProcessing={isProcessing}
        error={actionError}
        onConfirm={confirmAction}
        onCancel={dismissAction}
      />
    </div>
  );
}
