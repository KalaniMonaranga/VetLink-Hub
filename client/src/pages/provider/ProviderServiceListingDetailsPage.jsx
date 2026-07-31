import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { serviceListingService } from '../../services/serviceListingService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ServiceStatusBadge } from '../../components/marketplace/ServiceStatusBadge';
import {
  SERVICE_CATEGORY_LABELS,
  SUPPORTED_SPECIES_LABELS,
  PRICING_UNIT_LABELS,
} from '../../config/marketplaceConstants';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot manage this listing.',
    404: 'This service listing was not found.',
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

function formatPrice(price) {
  if (!price || typeof price.amount !== 'number') return 'Not set';
  return `${price.currency || ''} ${price.amount} (${PRICING_UNIT_LABELS[price.pricingUnit] || price.pricingUnit})`;
}

export function ProviderServiceListingDetailsPage() {
  const { serviceListingId } = useParams();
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
      const result = await serviceListingService.getMyListing(serviceListingId);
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
  }, [serviceListingId]);

  useEffect(() => {
    if (location.state?.listingCreated) {
      setSuccessMessage('Service listing created successfully.');
      navigate(location.pathname, { replace: true, state: {} });
    } else if (location.state?.listingUpdated) {
      setSuccessMessage('Service listing updated successfully.');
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
      if (pendingAction === 'deactivate') {
        await serviceListingService.deactivateListing(serviceListingId);
        navigate('/provider/services', { state: { listingDeactivated: true } });
        return;
      }
      let updated;
      if (pendingAction === 'pause') updated = await serviceListingService.pauseListing(serviceListingId);
      if (pendingAction === 'publish') updated = await serviceListingService.publishListing(serviceListingId);
      if (pendingAction === 'reactivate')
        updated = await serviceListingService.reactivateListing(serviceListingId);
      if (updated) setListing(updated);
      setPendingAction(null);
    } catch (error) {
      setActionError(friendlyErrorFor(error));
    } finally {
      setIsProcessing(false);
    }
  };

  const actionCopy = {
    pause: { title: 'Pause listing?', message: 'This listing will no longer be visible to pet owners.' },
    publish: { title: 'Publish listing?', message: 'This listing will become visible to pet owners.' },
    reactivate: { title: 'Reactivate listing?', message: 'This listing will be published again.' },
    deactivate: {
      title: 'Deactivate listing?',
      message: 'This will remove the listing from your active list.',
    },
  };

  if (isLoading) {
    return <AppLoader label="Loading service listing..." />;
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
      <Link to="/provider/services" className="pet-form__back-link">
        Back to My Services
      </Link>

      {successMessage && (
        <p className="form-success" role="status">
          {successMessage}
        </p>
      )}

      <header className="provider-listing-details-page__header">
        <div>
          <h2>{listing.title}</h2>
          <p className="provider-listing-details-page__id">{listing.serviceListingId}</p>
        </div>
        <ServiceStatusBadge status={listing.status} />
      </header>

      {listing.status === 'rejected' && listing.rejectionReason && (
        <p className="form-error">{listing.rejectionReason}</p>
      )}

      <dl className="appointment-details-grid">
        <div>
          <dt>Category</dt>
          <dd>{SERVICE_CATEGORY_LABELS[listing.category] || listing.category}</dd>
        </div>
        <div>
          <dt>Price</dt>
          <dd>{formatPrice(listing.price)}</dd>
        </div>
        <div>
          <dt>Duration</dt>
          <dd>{listing.durationMinutes} minutes</dd>
        </div>
        <div>
          <dt>Supported species</dt>
          <dd>
            {(listing.supportedSpecies || [])
              .map((species) => SUPPORTED_SPECIES_LABELS[species] || species)
              .join(', ') || 'None specified'}
          </dd>
        </div>
        <div>
          <dt>Location</dt>
          <dd>
            {listing.address?.city}
            {listing.address?.district ? `, ${listing.address.district}` : ''}
          </dd>
        </div>
      </dl>

      <div className="provider-listing-details-page__description">
        <h3>Description</h3>
        <p>{listing.description}</p>
      </div>

      {listing.availabilityNotes && (
        <div className="provider-listing-details-page__description">
          <h3>Availability notes</h3>
          <p>{listing.availabilityNotes}</p>
        </div>
      )}

      <div className="pet-form__actions">
        <Link to={`/provider/services/${listing.serviceListingId}/edit`} className="btn btn--secondary">
          Edit
        </Link>
        {listing.status === 'draft' && (
          <button type="button" className="btn btn--secondary" onClick={() => requestAction('publish')}>
            Publish
          </button>
        )}
        {listing.status === 'published' && (
          <button type="button" className="btn btn--secondary" onClick={() => requestAction('pause')}>
            Pause
          </button>
        )}
        {listing.status === 'paused' && (
          <button type="button" className="btn btn--secondary" onClick={() => requestAction('reactivate')}>
            Reactivate
          </button>
        )}
        <button type="button" className="btn btn--danger" onClick={() => requestAction('deactivate')}>
          Deactivate
        </button>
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
