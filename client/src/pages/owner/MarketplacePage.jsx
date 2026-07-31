import { useEffect, useState } from 'react';
import { serviceListingService } from '../../services/serviceListingService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { ServiceListingCard } from '../../components/marketplace/ServiceListingCard';
import { ServiceFilters } from '../../components/marketplace/ServiceFilters';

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
    return { ...error, message: 'Unable to load the marketplace right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

function buildQueryParams(filters) {
  const params = {};
  if (filters.search?.trim()) params.search = filters.search.trim();
  if (filters.category) params.category = filters.category;
  if (filters.species) params.species = filters.species;
  if (filters.city?.trim()) params.city = filters.city.trim();
  if (filters.sort) params.sort = filters.sort;
  return params;
}

export function MarketplacePage() {
  const [listings, setListings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [filters, setFilters] = useState({ search: '', category: '', species: '', city: '', sort: 'newest' });

  const loadListings = async (activeFilters) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await serviceListingService.searchMarketplace(buildQueryParams(activeFilters));
      setListings(Array.isArray(result) ? result : []);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadListings(filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleApplyFilters = () => {
    loadListings(filters);
  };

  return (
    <div className="marketplace-page">
      <div className="provider-bookings-page__header">
        <h2>Marketplace</h2>
        <p>Browse services offered by verified providers near you.</p>
      </div>

      <ServiceFilters filters={filters} onChange={setFilters} onSubmit={handleApplyFilters} />

      {isLoading && <AppLoader label="Loading services..." />}

      {!isLoading && loadError && (
        <ErrorMessage
          message={loadError.message}
          details={loadError.details}
          requestId={loadError.requestId}
          onRetry={() => loadListings(filters)}
        />
      )}

      {!isLoading && !loadError && listings.length === 0 && (
        <EmptyState title="No services found" message="Try adjusting your search or filters." />
      )}

      {!isLoading && !loadError && listings.length > 0 && (
        <section className="marketplace-grid" aria-label="Available services">
          {listings.map((listing) => (
            <ServiceListingCard
              key={listing.serviceListingId}
              listing={listing}
              to={`/owner/marketplace/services/${listing.serviceListingId}`}
            />
          ))}
        </section>
      )}
    </div>
  );
}
