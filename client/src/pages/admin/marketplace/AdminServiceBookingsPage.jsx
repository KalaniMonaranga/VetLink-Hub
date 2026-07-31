import { useCallback, useEffect, useState } from 'react';
import { adminMarketplaceService } from '../../../services/adminMarketplaceService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { EmptyState } from '../../../components/common/EmptyState';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader';
import { AdminFilterBar } from '../../../components/admin/AdminFilterBar';
import { AdminStatusFilter } from '../../../components/admin/AdminStatusFilter';
import { AdminDataTable } from '../../../components/admin/AdminDataTable';
import { AdminPagination } from '../../../components/admin/AdminPagination';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { useServiceBookingRealtime } from '../../../hooks/useServiceBookingRealtime';

const STATUS_OPTIONS = [
  { value: 'requested', label: 'Requested' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled_by_owner', label: 'Cancelled by owner' },
  { value: 'cancelled_by_provider', label: 'Cancelled by provider' },
];

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Please review the filters.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access marketplace moderation.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load service bookings right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

export function AdminServiceBookingsPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const buildParams = (targetPage) => ({
    page: targetPage,
    limit: 25,
    search: search || undefined,
    status: status || undefined,
  });

  const loadBookings = async (params) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminMarketplaceService.listServiceBookings(params);
      setItems(Array.isArray(result.items) ? result.items : []);
      setPagination(result.pagination);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadBookings({ page: 1, limit: 25 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useServiceBookingRealtime(
    useCallback(() => {
      loadBookings(buildParams(page));
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, search, status])
  );

  const applyFilters = () => {
    setPage(1);
    loadBookings(buildParams(1));
  };

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    loadBookings(buildParams(nextPage));
  };

  return (
    <div className="admin-page">
      <AdminPageHeader title="Service Bookings" description="Monitor service bookings across the marketplace." />

      <AdminFilterBar onSubmit={applyFilters}>
        <div className="form-field">
          <label htmlFor="booking-search">Search</label>
          <input
            id="booking-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Booking ID"
          />
        </div>
        <AdminStatusFilter id="booking-status" label="Status" value={status} onChange={setStatus} options={STATUS_OPTIONS} />
        <button type="submit" className="btn btn--primary">
          Apply Filters
        </button>
      </AdminFilterBar>

      {isLoading && <AppLoader label="Loading service bookings..." />}

      {!isLoading && loadError && (
        <ErrorMessage
          message={loadError.message}
          details={loadError.details}
          requestId={loadError.requestId}
          onRetry={() => loadBookings(buildParams(page))}
        />
      )}

      {!isLoading && !loadError && items.length === 0 && (
        <EmptyState title="No service bookings found" message="Try adjusting your search or filters." />
      )}

      {!isLoading && !loadError && items.length > 0 && (
        <>
          <AdminDataTable
            caption="Service bookings"
            columns={[
              { key: 'serviceBookingId', label: 'Booking ID' },
              { key: 'service', label: 'Service', render: (row) => row.serviceSnapshot?.title || 'Unknown' },
              { key: 'provider', label: 'Provider', render: (row) => row.providerSnapshot?.providerId || 'Unknown' },
              { key: 'pet', label: 'Pet', render: (row) => row.petSnapshot?.name || 'Unknown' },
              { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
            ]}
            rows={items.map((b) => ({ id: b.serviceBookingId, ...b }))}
            getRowLink={(row) => `/admin/marketplace/bookings/${row.serviceBookingId}`}
          />
          <AdminPagination pagination={pagination} onPageChange={handlePageChange} />
        </>
      )}
    </div>
  );
}
