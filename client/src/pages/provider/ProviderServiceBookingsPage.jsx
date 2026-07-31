import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { serviceBookingService } from '../../services/serviceBookingService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { BookingStatusBadge } from '../../components/marketplace/BookingStatusBadge';
import { useServiceBookingRealtime } from '../../hooks/useServiceBookingRealtime';

const FILTERS = [
  { key: 'active', label: 'Active', statuses: ['requested', 'accepted', 'in_progress'] },
  { key: 'requested', label: 'Requested', statuses: ['requested'] },
  { key: 'completed', label: 'Completed', statuses: ['completed'] },
  {
    key: 'closed',
    label: 'Closed',
    statuses: ['rejected', 'cancelled_by_owner', 'cancelled_by_provider'],
  },
  { key: 'all', label: 'All', statuses: null },
];

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access service bookings.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load bookings right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

function formatDateTime(value) {
  if (!value) return 'Not set';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Not set';
  return parsed.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function ProviderServiceBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [activeFilter, setActiveFilter] = useState('active');
  const [search, setSearch] = useState('');

  const loadBookings = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await serviceBookingService.listBookingsForProvider();
      setBookings(Array.isArray(result) ? result : []);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  useServiceBookingRealtime(
    useCallback(() => {
      loadBookings();
    }, [])
  );

  const filteredBookings = useMemo(() => {
    const filter = FILTERS.find((f) => f.key === activeFilter);
    let result = bookings;
    if (filter?.statuses) {
      result = result.filter((booking) => filter.statuses.includes(booking.status));
    }
    if (search.trim()) {
      const term = search.trim().toLowerCase();
      result = result.filter((booking) => {
        const haystack = `${booking.serviceListingSnapshot?.title || ''} ${
          booking.petSnapshot?.name || ''
        }`.toLowerCase();
        return haystack.includes(term);
      });
    }
    return result;
  }, [bookings, activeFilter, search]);

  if (isLoading) {
    return <AppLoader label="Loading service bookings..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadBookings}
      />
    );
  }

  return (
    <div className="provider-bookings-page">
      <div className="provider-bookings-page__header">
        <h2>Service Bookings</h2>
        <p>Review and respond to booking requests from pet owners.</p>
      </div>

      {bookings.length === 0 ? (
        <EmptyState title="No bookings yet" message="Bookings from pet owners will appear here." />
      ) : (
        <>
          <div className="marketplace-filters marketplace-filters--inline">
            <div className="form-field">
              <label htmlFor="booking-search">Search</label>
              <input
                id="booking-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by service or pet name"
              />
            </div>
          </div>

          <div className="appointment-filter-tabs" role="tablist" aria-label="Filter bookings">
            {FILTERS.map((filter) => (
              <button
                key={filter.key}
                type="button"
                role="tab"
                aria-selected={activeFilter === filter.key}
                className={`appointment-filter-tab${
                  activeFilter === filter.key ? ' appointment-filter-tab--active' : ''
                }`}
                onClick={() => setActiveFilter(filter.key)}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {filteredBookings.length === 0 ? (
            <EmptyState title="No bookings in this view" message="Try a different filter." />
          ) : (
            <div className="provider-listings-table" role="table" aria-label="Service bookings">
              <div className="provider-listings-table__row provider-listings-table__row--head" role="row">
                <span role="columnheader">Service</span>
                <span role="columnheader">Pet</span>
                <span role="columnheader">Requested Start</span>
                <span role="columnheader">Status</span>
                <span role="columnheader">Actions</span>
              </div>
              {filteredBookings.map((booking) => (
                <div className="provider-listings-table__row" role="row" key={booking.serviceBookingId}>
                  <span role="cell" data-label="Service">{booking.serviceListingSnapshot?.title || 'Service'}</span>
                  <span role="cell" data-label="Pet">{booking.petSnapshot?.name || 'Pet'}</span>
                  <span role="cell" data-label="Requested Start">{formatDateTime(booking.requestedStart)}</span>
                  <span role="cell" data-label="Status">
                    <BookingStatusBadge status={booking.status} />
                  </span>
                  <span role="cell" data-label="Actions">
                    <Link to={`/provider/bookings/${booking.serviceBookingId}`} className="btn btn--secondary">
                      View
                    </Link>
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
