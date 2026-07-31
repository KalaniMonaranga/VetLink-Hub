import { useEffect, useState } from 'react';
import { adminAdoptionService } from '../../../services/adminAdoptionService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { EmptyState } from '../../../components/common/EmptyState';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader';
import { AdminFilterBar } from '../../../components/admin/AdminFilterBar';
import { AdminStatusFilter } from '../../../components/admin/AdminStatusFilter';
import { AdminDataTable } from '../../../components/admin/AdminDataTable';
import { AdminPagination } from '../../../components/admin/AdminPagination';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { SUPPORTED_SPECIES_OPTIONS } from '../../../config/marketplaceConstants';

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Published' },
  { value: 'reserved', label: 'Reserved' },
  { value: 'adopted', label: 'Adopted' },
  { value: 'closed', label: 'Closed' },
];

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Please review the filters.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access adoption moderation.',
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

export function AdminAdoptionListingsPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [search, setSearch] = useState('');
  const [species, setSpecies] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const buildParams = (targetPage) => ({
    page: targetPage,
    limit: 25,
    search: search || undefined,
    species: species || undefined,
    status: status || undefined,
  });

  const loadListings = async (params) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminAdoptionService.listAdoptionListings(params);
      setItems(Array.isArray(result.items) ? result.items : []);
      setPagination(result.pagination);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadListings({ page: 1, limit: 25 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyFilters = () => {
    setPage(1);
    loadListings(buildParams(1));
  };

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    loadListings(buildParams(nextPage));
  };

  return (
    <div className="admin-page">
      <AdminPageHeader title="Adoption Listings" description="Review and moderate adoption listings." />

      <AdminFilterBar onSubmit={applyFilters}>
        <div className="form-field">
          <label htmlFor="adoption-listing-search">Search</label>
          <input
            id="adoption-listing-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Listing ID or pet name"
          />
        </div>
        <AdminStatusFilter
          id="adoption-listing-species"
          label="Species"
          value={species}
          onChange={setSpecies}
          options={SUPPORTED_SPECIES_OPTIONS}
        />
        <AdminStatusFilter
          id="adoption-listing-status"
          label="Status"
          value={status}
          onChange={setStatus}
          options={STATUS_OPTIONS}
        />
        <button type="submit" className="btn btn--primary">
          Apply Filters
        </button>
      </AdminFilterBar>

      {isLoading && <AppLoader label="Loading adoption listings..." />}

      {!isLoading && loadError && (
        <ErrorMessage
          message={loadError.message}
          details={loadError.details}
          requestId={loadError.requestId}
          onRetry={() => loadListings(buildParams(page))}
        />
      )}

      {!isLoading && !loadError && items.length === 0 && (
        <EmptyState title="No adoption listings found" message="Try adjusting your search or filters." />
      )}

      {!isLoading && !loadError && items.length > 0 && (
        <>
          <AdminDataTable
            caption="Adoption listings"
            columns={[
              { key: 'adoptionListingId', label: 'Listing ID' },
              { key: 'petName', label: 'Pet Name' },
              { key: 'species', label: 'Species' },
              { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
            ]}
            rows={items.map((l) => ({ id: l.adoptionListingId, ...l }))}
            getRowLink={(row) => `/admin/adoptions/listings/${row.adoptionListingId}`}
          />
          <AdminPagination pagination={pagination} onPageChange={handlePageChange} />
        </>
      )}
    </div>
  );
}
