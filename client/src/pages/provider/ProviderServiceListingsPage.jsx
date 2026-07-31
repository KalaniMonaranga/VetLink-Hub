import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { serviceListingService } from '../../services/serviceListingService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ServiceStatusBadge } from '../../components/marketplace/ServiceStatusBadge';
import { SERVICE_CATEGORY_LABELS } from '../../config/marketplaceConstants';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot manage service listings.',
    404: 'Service listing was not found.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load service listings right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

export function ProviderServiceListingsPage() {
  const [listings, setListings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [pendingAction, setPendingAction] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [actionError, setActionError] = useState(null);

  const loadListings = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await serviceListingService.listMyListings();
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
      if (categoryFilter && listing.category !== categoryFilter) return false;
      if (statusFilter && listing.status !== statusFilter) return false;
      if (search.trim()) {
        const term = search.trim().toLowerCase();
        const haystack = `${listing.title || ''} ${listing.description || ''}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [listings, search, categoryFilter, statusFilter]);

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
      if (pendingAction.action === 'pause') {
        updated = await serviceListingService.pauseListing(pendingAction.listing.serviceListingId);
      } else if (pendingAction.action === 'publish') {
        updated = await serviceListingService.publishListing(pendingAction.listing.serviceListingId);
      } else if (pendingAction.action === 'reactivate') {
        updated = await serviceListingService.reactivateListing(pendingAction.listing.serviceListingId);
      } else if (pendingAction.action === 'deactivate') {
        await serviceListingService.deactivateListing(pendingAction.listing.serviceListingId);
        setListings((prev) =>
          prev.filter((item) => item.serviceListingId !== pendingAction.listing.serviceListingId)
        );
        setPendingAction(null);
        return;
      }
      if (updated) {
        setListings((prev) =>
          prev.map((item) => (item.serviceListingId === updated.serviceListingId ? updated : item))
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
    pause: {
      title: 'Pause listing?',
      message: 'This listing will no longer be visible to pet owners in the marketplace until reactivated.',
      confirmLabel: 'Pause Listing',
    },
    publish: {
      title: 'Publish listing?',
      message: 'This listing will become visible to pet owners in the marketplace.',
      confirmLabel: 'Publish Listing',
    },
    reactivate: {
      title: 'Reactivate listing?',
      message: 'This listing will be published again and visible to pet owners.',
      confirmLabel: 'Reactivate Listing',
    },
    deactivate: {
      title: 'Deactivate listing?',
      message: 'This will remove the listing from your active list. This action cannot be undone from here.',
      confirmLabel: 'Deactivate Listing',
    },
  };

  if (isLoading) {
    return <AppLoader label="Loading your service listings..." />;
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
          <h2>My Services</h2>
          <p>Create and manage the services you offer to pet owners.</p>
        </div>
        <Link to="/provider/services/new" className="btn btn--primary">
          Add Service
        </Link>
      </div>

      {listings.length === 0 ? (
        <EmptyState
          title="No service listings yet"
          message="Create your first service listing to start receiving bookings."
          actionLabel="Add Service"
          actionTo="/provider/services/new"
        />
      ) : (
        <>
          <div className="marketplace-filters marketplace-filters--inline">
            <div className="form-field">
              <label htmlFor="listing-search">Search</label>
              <input
                id="listing-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by title or description"
              />
            </div>
            <div className="form-field">
              <label htmlFor="listing-category-filter">Category</label>
              <select
                id="listing-category-filter"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="">All categories</option>
                {Object.entries(SERVICE_CATEGORY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="listing-status-filter">Status</label>
              <select
                id="listing-status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All statuses</option>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="paused">Paused</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          {filteredListings.length === 0 ? (
            <EmptyState title="No matching listings" message="Try adjusting your search or filters." />
          ) : (
            <div className="provider-listings-table" role="table" aria-label="Your service listings">
              <div className="provider-listings-table__row provider-listings-table__row--head" role="row">
                <span role="columnheader">Title</span>
                <span role="columnheader">Category</span>
                <span role="columnheader">Status</span>
                <span role="columnheader">Actions</span>
              </div>
              {filteredListings.map((listing) => (
                <div className="provider-listings-table__row" role="row" key={listing.serviceListingId}>
                  <span role="cell" data-label="Title" className="provider-listings-table__title">
                    <Link to={`/provider/services/${listing.serviceListingId}`}>{listing.title}</Link>
                  </span>
                  <span role="cell" data-label="Category">
                    {SERVICE_CATEGORY_LABELS[listing.category] || listing.category}
                  </span>
                  <span role="cell" data-label="Status">
                    <ServiceStatusBadge status={listing.status} />
                  </span>
                  <span role="cell" data-label="Actions" className="provider-listings-table__actions">
                    <Link
                      to={`/provider/services/${listing.serviceListingId}/edit`}
                      className="btn btn--secondary"
                    >
                      Edit
                    </Link>
                    {listing.status === 'draft' && (
                      <button
                        type="button"
                        className="btn btn--secondary"
                        onClick={() => requestAction(listing, 'publish')}
                      >
                        Publish
                      </button>
                    )}
                    {listing.status === 'published' && (
                      <button
                        type="button"
                        className="btn btn--secondary"
                        onClick={() => requestAction(listing, 'pause')}
                      >
                        Pause
                      </button>
                    )}
                    {listing.status === 'paused' && (
                      <button
                        type="button"
                        className="btn btn--secondary"
                        onClick={() => requestAction(listing, 'reactivate')}
                      >
                        Reactivate
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn--danger"
                      onClick={() => requestAction(listing, 'deactivate')}
                    >
                      Deactivate
                    </button>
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
