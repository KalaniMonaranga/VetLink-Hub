import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { providerLocationService } from '../../services/providerLocationService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { BaseMap } from '../../components/maps/BaseMap';
import { LocationMarker } from '../../components/maps/LocationMarker';
import { formatAvailabilityLabel } from '../../utils/providerLocationUtils';
import { SERVICE_CATEGORY_LABELS } from '../../config/marketplaceConstants';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    404: 'This Service Provider was not found.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load this provider right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

export function PublicProviderProfilePage() {
  const { providerId } = useParams();

  const [provider, setProvider] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadProvider = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await providerLocationService.getPublicProvider(providerId);
      setProvider(result);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProvider();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [providerId]);

  if (isLoading) {
    return <AppLoader label="Loading provider profile..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadProvider}
      />
    );
  }

  const position = provider.location?.coordinates
    ? [provider.location.coordinates[1], provider.location.coordinates[0]]
    : null;

  return (
    <div className="public-provider-profile-page">
      <Link to="/owner/providers/nearby" className="pet-form__back-link">
        Back to Nearby Providers
      </Link>

      <header className="appointment-details-page__header">
        <h2>{provider.businessName}</h2>
      </header>

      {provider.description && <p>{provider.description}</p>}

      <dl className="appointment-details-grid">
        <div>
          <dt>Availability</dt>
          <dd>{formatAvailabilityLabel(provider.availabilityStatus)}</dd>
        </div>
      </dl>

      {position && provider.locationVisibility !== 'hidden' && (
        <BaseMap center={position} height={400} className="public-provider-profile-page__map">
          <LocationMarker position={position} popupText={provider.businessName} />
        </BaseMap>
      )}

      <section>
        <h3>Service Listings</h3>
        {provider.serviceListings?.length > 0 ? (
          <ul className="nearby-provider-list">
            {provider.serviceListings.map((listing) => (
              <li key={listing.serviceListingId} className="nearby-provider-card">
                <article>
                  <Link to={`/owner/marketplace/services/${listing.serviceListingId}`}>
                    {listing.title}
                  </Link>
                  <p>{SERVICE_CATEGORY_LABELS[listing.category] || listing.category}</p>
                </article>
              </li>
            ))}
          </ul>
        ) : (
          <p className="pet-form__notice">No active service listings for this provider.</p>
        )}
      </section>
    </div>
  );
}
