import { Link } from 'react-router-dom';
import { formatDistanceKm } from '../../utils/distanceUtils';
import { formatAvailabilityLabel, formatStartingPrice } from '../../utils/providerLocationUtils';
import { SERVICE_CATEGORY_LABELS, SUPPORTED_SPECIES_LABELS } from '../../config/marketplaceConstants';

export function NearbyProviderCard({ provider, isSelected, onSelect }) {
  const categories = [...new Set((provider.serviceListings || []).map((listing) => listing.category))];
  const species = [
    ...new Set((provider.serviceListings || []).flatMap((listing) => listing.supportedSpecies || [])),
  ];
  const isMobile = provider.serviceListings?.some((listing) => listing.serviceLocation?.homeVisitAvailable);
  const startingPrice = formatStartingPrice(provider.serviceListings);

  return (
    <li className={`nearby-provider-card${isSelected ? ' nearby-provider-card--selected' : ''}`}>
      <article aria-labelledby={`${provider.providerId}-name`}>
        <button
          type="button"
          className="nearby-provider-card__select"
          onClick={() => onSelect(provider.providerId)}
        >
          <div className="nearby-provider-card__header">
            <span id={`${provider.providerId}-name`} className="nearby-provider-card__name">
              {provider.businessName}
            </span>
          </div>

          {formatDistanceKm(provider.distanceKm) && (
            <p className="nearby-provider-card__distance">
              {formatDistanceKm(provider.distanceKm)} <span>(Approximate direct distance)</span>
            </p>
          )}

          <dl className="nearby-provider-card__meta">
            <div>
              <dt>Availability</dt>
              <dd>{formatAvailabilityLabel(provider.availabilityStatus)}</dd>
            </div>
            <div>
              <dt>Mobile Service</dt>
              <dd>{isMobile ? 'Yes' : 'No'}</dd>
            </div>
          </dl>

          {categories.length > 0 && (
            <p className="nearby-provider-card__tags">
              Services: {categories.map((c) => SERVICE_CATEGORY_LABELS[c] || c).join(', ')}
            </p>
          )}
          {species.length > 0 && (
            <p className="nearby-provider-card__tags">
              Species: {species.map((s) => SUPPORTED_SPECIES_LABELS[s] || s).join(', ')}
            </p>
          )}
          {startingPrice && <p className="nearby-provider-card__price">{startingPrice}</p>}
        </button>

        <div className="nearby-provider-card__actions">
          <Link to={`/owner/providers/${provider.providerId}`} className="btn btn--secondary">
            View Provider
          </Link>
        </div>
      </article>
    </li>
  );
}
