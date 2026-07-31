import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminMarketplaceService } from '../../../services/adminMarketplaceService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { AdminDetailSection } from '../../../components/admin/AdminDetailSection';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access marketplace moderation.',
    404: 'This service booking was not found.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load this booking right now. Please try again later.' };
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
  return parsed.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function AdminServiceBookingDetailsPage() {
  const { serviceBookingId } = useParams();

  const [booking, setBooking] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadBooking = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminMarketplaceService.getServiceBooking(serviceBookingId);
      setBooking(result);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadBooking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceBookingId]);

  if (isLoading) {
    return <AppLoader label="Loading service booking..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadBooking}
      />
    );
  }

  return (
    <div className="admin-page">
      <Link to="/admin/marketplace/bookings" className="pet-form__back-link">
        Back to Service Bookings
      </Link>

      <header className="admin-page-header">
        <div>
          <h2>{booking.serviceSnapshot?.title || 'Service Booking'}</h2>
          <p className="admin-page__id">{booking.serviceBookingId}</p>
        </div>
        <StatusBadge status={booking.status} />
      </header>

      <p className="pet-form__notice">
        Admin monitoring is read-only. Booking price and completion status cannot be changed from this view.
      </p>

      <AdminDetailSection
        title="Booking Information"
        fields={[
          { label: 'Provider', value: booking.providerSnapshot?.providerId },
          { label: 'Provider Business Name', value: booking.providerSnapshot?.businessName },
          { label: 'Pet', value: booking.petSnapshot?.name },
          { label: 'Requested Start', value: formatDateTime(booking.requestedStart) },
          { label: 'Requested End', value: formatDateTime(booking.requestedEnd) },
          {
            label: 'Price',
            value: booking.priceSnapshot
              ? `${booking.priceSnapshot.currency} ${booking.priceSnapshot.amount}`
              : null,
          },
        ]}
      />

      <AdminDetailSection
        title="Payment"
        fields={[{ label: 'Payment Status', value: 'Online payment is not available.' }]}
      />

      {booking.rejectionReason && (
        <AdminDetailSection
          title="Rejection Reason"
          fields={[{ label: 'Reason', value: booking.rejectionReason }]}
        />
      )}

      {booking.cancellationReason && (
        <AdminDetailSection
          title="Cancellation Reason"
          fields={[{ label: 'Reason', value: booking.cancellationReason }]}
        />
      )}
    </div>
  );
}
