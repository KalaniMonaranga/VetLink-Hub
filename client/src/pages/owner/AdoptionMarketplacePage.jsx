import { useEffect, useState } from 'react';
import { adoptionListingService } from '../../services/adoptionListingService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { AdoptionListingCard } from '../../components/marketplace/AdoptionListingCard';
import { SUPPORTED_SPECIES_OPTIONS } from '../../config/marketplaceConstants';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    401: 'Your session has expired. Please sign in again.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load adoption listings right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

export function AdoptionMarketplacePage() {
  const [listings, setListings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [search, setSearch] = useState('');
  const [species, setSpecies] = useState('');
  const [city, setCity] = useState('');

  const loadListings = async (params) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adoptionListingService.searchAdoptions(params);
      setListings(Array.isArray(result) ? result : []);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadListings({});
  }, []);

  const handleApplyFilters = (event) => {
    event.preventDefault();
    const params = {};
    if (search.trim()) params.search = search.trim();
    if (species) params.species = species;
    if (city.trim()) params.city = city.trim();
    loadListings(params);
  };

  return (
    <div className="marketplace-page">
      <div className="provider-bookings-page__header">
        <h2>Adoption Marketplace</h2>
        <p>Browse pets available for adoption from verified providers.</p>
      </div>

      <form className="marketplace-filters" role="search" aria-label="Filter adoption listings" onSubmit={handleApplyFilters}>
        <div className="form-field">
          <label htmlFor="adoption-search">Search</label>
          <input
            id="adoption-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by pet name or breed"
          />
        </div>
        <div className="form-field">
          <label htmlFor="adoption-species">Species</label>
          <select id="adoption-species" value={species} onChange={(e) => setSpecies(e.target.value)}>
            <option value="">All species</option>
            {SUPPORTED_SPECIES_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="adoption-city">City</label>
          <input id="adoption-city" type="text" value={city} onChange={(e) => setCity(e.target.value)} />
        </div>
        <button type="submit" className="btn btn--primary marketplace-filters__submit">
          Apply Filters
        </button>
      </form>

      {isLoading && <AppLoader label="Loading adoption listings..." />}

      {!isLoading && loadError && (
        <ErrorMessage
          message={loadError.message}
          details={loadError.details}
          requestId={loadError.requestId}
          onRetry={() => loadListings({})}
        />
      )}

      {!isLoading && !loadError && listings.length === 0 && (
        <EmptyState title="No pets found" message="Try adjusting your search or filters." />
      )}

      {!isLoading && !loadError && listings.length > 0 && (
        <section className="marketplace-grid" aria-label="Available pets for adoption">
          {listings.map((listing) => (
            <AdoptionListingCard
              key={listing.adoptionListingId}
              listing={listing}
              to={`/owner/adoptions/${listing.adoptionListingId}`}
            />
          ))}
        </section>
      )}
    </div>
  );
}
