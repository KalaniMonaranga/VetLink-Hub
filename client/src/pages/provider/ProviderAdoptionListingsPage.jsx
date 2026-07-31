import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { adoptionListingService } from '../../services/adoptionListingService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { AdoptionStatusBadge } from '../../components/marketplace/AdoptionStatusBadge';
import { SUPPORTED_SPECIES_LABELS } from '../../config/marketplaceConstants';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot manage adoption listings.',
    404: 'Adoption listing was not found.',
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

export function ProviderAdoptionListingsPage() {
  const [listings, setListings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [search, setSearch] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [pendingAction, setPendingAction] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [actionError, setActionError] = useState(null);

  const loadListings = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adoptionListingService.listMyListings();
      setListings(Array.isArray(result) ? result : []);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadListings();
  }, []);

  const filteredListings = useMemo(() => {
    return listings.filter((listing) => {
      if (speciesFilter && listing.species !== speciesFilter) return false;
      if (statusFilter && listing.status !== statusFilter) return false;
      if (search.trim()) {
        const term = search.trim().toLowerCase();
        const haystack = `${listing.petName || ''} ${listing.breed || ''}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [listings, search, speciesFilter, statusFilter]);

  const requestAction = (listing, action) => {
    setPendingAction({ listing, action });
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
      if (pendingAction.action === 'publish') {
        updated = await adoptionListingService.publishListing(pendingAction.listing.adoptionListingId);
      } else if (pendingAction.action === 'close') {
        updated = await adoptionListingService.closeListing(pendingAction.listing.adoptionListingId);
      } else if (pendingAction.action === 'mark-adopted') {
        updated = await adoptionListingService.markAdopted(pendingAction.listing.adoptionListingId);
      }
      if (updated) {
        setListings((prev) =>
          prev.map((item) => (item.adoptionListingId === updated.adoptionListingId ? updated : item))
        );
      }
      setPendingAction(null);
    } catch (error) {
      setActionError(friendlyErrorFor(error));
    } finally {
      setIsProcessing(false);
    }
  };

  const actionCopy = {
    publish: { title: 'Publish listing?', message: 'This pet will become visible in the adoption marketplace.', confirmLabel: 'Publish' },
    close: { title: 'Close listing?', message: 'This listing will be closed and no longer accept applications.', confirmLabel: 'Close Listing' },
    'mark-adopted': { title: 'Mark as adopted?', message: 'This pet will be marked as adopted and removed from the marketplace.', confirmLabel: 'Mark Adopted' },
  };

  if (isLoading) {
    return <AppLoader label="Loading your adoption listings..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadListings}
      />
    );
  }

  return (
    <div className="provider-listings-page">
      <div className="provider-listings-page__header">
        <div>
          <h2>Adoption Listings</h2>
          <p>List pets available for adoption.</p>
        </div>
        <Link to="/provider/adoptions/new" className="btn btn--primary">
          Add Adoption Listing
        </Link>
      </div>

      {listings.length === 0 ? (
        <EmptyState
          title="No adoption listings yet"
          message="Create your first adoption listing."
          actionLabel="Add Adoption Listing"
          actionTo="/provider/adoptions/new"
        />
      ) : (
        <>
          <div className="marketplace-filters marketplace-filters--inline">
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
              <label htmlFor="adoption-species-filter">Species</label>
              <select
                id="adoption-species-filter"
                value={speciesFilter}
                onChange={(e) => setSpeciesFilter(e.target.value)}
              >
                <option value="">All species</option>
                {Object.entries(SUPPORTED_SPECIES_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="adoption-status-filter">Status</label>
              <select
                id="adoption-status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All statuses</option>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="reserved">Reserved</option>
                <option value="adopted">Adopted</option>
              </select>
            </div>
          </div>

          {filteredListings.length === 0 ? (
            <EmptyState title="No matching listings" message="Try adjusting your search or filters." />
          ) : (
            <div className="provider-listings-table" role="table" aria-label="Your adoption listings">
              <div className="provider-listings-table__row provider-listings-table__row--head" role="row">
                <span role="columnheader">Pet</span>
                <span role="columnheader">Species</span>
                <span role="columnheader">Status</span>
                <span role="columnheader">Actions</span>
              </div>
              {filteredListings.map((listing) => (
                <div className="provider-listings-table__row" role="row" key={listing.adoptionListingId}>
                  <span role="cell" data-label="Pet" className="provider-listings-table__title">
                    <Link to={`/provider/adoptions/${listing.adoptionListingId}`}>{listing.petName}</Link>
                  </span>
                  <span role="cell" data-label="Species">
                    {SUPPORTED_SPECIES_LABELS[listing.species] || listing.species}
                  </span>
                  <span role="cell" data-label="Status">
                    <AdoptionStatusBadge status={listing.status} />
                  </span>
                  <span role="cell" data-label="Actions" className="provider-listings-table__actions">
                    <Link to={`/provider/adoptions/${listing.adoptionListingId}/edit`} className="btn btn--secondary">
                      Edit
                    </Link>
                    {listing.status === 'draft' && (
                      <button type="button" className="btn btn--secondary" onClick={() => requestAction(listing, 'publish')}>
                        Publish
                      </button>
                    )}
                    {(listing.status === 'published' || listing.status === 'reserved') && (
                      <button type="button" className="btn btn--secondary" onClick={() => requestAction(listing, 'mark-adopted')}>
                        Mark Adopted
                      </button>
                    )}
                    {listing.status !== 'adopted' && (
                      <button type="button" className="btn btn--danger" onClick={() => requestAction(listing, 'close')}>
                        Close
                      </button>
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        isOpen={Boolean(pendingAction)}
        title={pendingAction ? actionCopy[pendingAction.action].title : ''}
        message={pendingAction ? actionCopy[pendingAction.action].message : ''}
        confirmLabel={pendingAction ? actionCopy[pendingAction.action].confirmLabel : 'Confirm'}
        isProcessing={isProcessing}
        error={actionError}
        onConfirm={confirmAction}
        onCancel={dismissAction}
      />
    </div>
  );
}
