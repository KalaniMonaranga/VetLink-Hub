import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adoptionListingService } from '../../services/adoptionListingService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { AdoptionStatusBadge } from '../../components/marketplace/AdoptionStatusBadge';
import { SUPPORTED_SPECIES_LABELS } from '../../config/marketplaceConstants';
import { SPECIES_FALLBACK_IMAGES } from '../../config/marketplaceImages';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    401: 'Your session has expired. Please sign in again.',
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

export function AdoptionListingDetailsPage() {
  const { adoptionListingId } = useParams();

  const [listing, setListing] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [realPhotoFailed, setRealPhotoFailed] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const result = await adoptionListingService.getPublicListing(adoptionListingId);
        if (isMounted) setListing(result);
      } catch (error) {
        if (isMounted) setLoadError(friendlyErrorFor(error));
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [adoptionListingId]);

  if (isLoading) {
    return <AppLoader label="Loading adoption listing..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage message={loadError.message} details={loadError.details} requestId={loadError.requestId} />
    );
  }

  const canApply = listing.status === 'published';
  const hasRealPhotoUrl = Boolean(listing.images?.[0]?.url);
  const isShowingRealPhoto = hasRealPhotoUrl && !realPhotoFailed;
  const heroImageUrl = isShowingRealPhoto
    ? listing.images[0].url
    : SPECIES_FALLBACK_IMAGES[listing.species] || SPECIES_FALLBACK_IMAGES.other;

  return (
    <div className="service-details-page">
      <Link to="/owner/adoptions" className="pet-form__back-link">
        Back to Adoption Marketplace
      </Link>

      <div className="listing-details-hero">
        <img
          src={heroImageUrl}
          alt=""
          className="listing-details-hero__image"
          onError={() => setRealPhotoFailed(true)}
        />
        {!isShowingRealPhoto && (
          <span className="listing-details-hero__tag">Photo not yet provided — illustrative only</span>
        )}
      </div>

      <header className="provider-listing-details-page__header">
        <div>
          <h2>{listing.petName}</h2>
          <p>{listing.providerProfile?.businessName || 'Service Provider'}</p>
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
        <h3>About {listing.petName}</h3>
        <p>{listing.description}</p>
      </div>

      {listing.vaccinationSummary && (
        <div className="provider-listing-details-page__description">
          <h3>Vaccination summary</h3>
          <p>{listing.vaccinationSummary}</p>
        </div>
      )}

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

      {listing.specialCareNeeds && (
        <div className="provider-listing-details-page__description">
          <h3>Special care needs</h3>
          <p>{listing.specialCareNeeds}</p>
        </div>
      )}

      {canApply ? (
        <div className="pet-form__actions">
          <Link to={`/owner/adoptions/${listing.adoptionListingId}/apply`} className="btn btn--primary">
            Apply to Adopt
          </Link>
        </div>
      ) : (
        <p className="pet-form__notice">This pet is not currently accepting new applications.</p>
      )}
    </div>
  );
}
