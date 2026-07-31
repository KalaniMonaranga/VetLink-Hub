import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { serviceBookingService } from '../../services/serviceBookingService';
import { reviewService } from '../../services/reviewService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { BookingStatusBadge } from '../../components/marketplace/BookingStatusBadge';
import { BookingTimeline } from '../../components/marketplace/BookingTimeline';
import { ReviewForm } from '../../components/marketplace/ReviewForm';
import { ReviewCard } from '../../components/marketplace/ReviewCard';

const CANCELLABLE_STATUSES = ['requested', 'accepted'];

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Unable to process this action.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to manage this booking.',
    404: 'This booking was not found.',
    409: error.message || 'This booking can no longer be changed.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Something went wrong on our end. Please try again.' };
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

export function OwnerServiceBookingDetailsPage() {
  const { serviceBookingId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [cancellationReason, setCancellationReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState(null);
  const cancellationInFlight = useRef(false);

  const [existingReview, setExistingReview] = useState(null);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const reviewInFlight = useRef(false);

  const loadBooking = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await serviceBookingService.getMyBooking(serviceBookingId);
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

  useEffect(() => {
    if (location.state?.bookingCreated) {
      setSuccessMessage('Booking request submitted successfully.');
      navigate(location.pathname, { replace: true, state: {} });
    } else if (location.state?.bookingCancelled) {
      setSuccessMessage('Booking cancelled successfully.');
      navigate(location.pathname, { replace: true, state: {} });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const handleCancelRequest = () => {
    setIsCancelDialogOpen(true);
    setCancelError(null);
    setCancellationReason('');
  };

  const handleCancelDismiss = () => {
    if (isCancelling) return;
    setIsCancelDialogOpen(false);
    setCancelError(null);
  };

  const handleCancelConfirm = async () => {
    if (cancellationInFlight.current) return;
    if (!cancellationReason.trim()) {
      setCancelError({ message: 'A cancellation reason is required.' });
      return;
    }

    cancellationInFlight.current = true;
    setIsCancelling(true);
    setCancelError(null);
    try {
      const updated = await serviceBookingService.cancelBookingAsOwner(
        serviceBookingId,
        cancellationReason.trim()
      );
      setBooking(updated);
      setIsCancelDialogOpen(false);
      setSuccessMessage('Booking cancelled successfully.');
    } catch (error) {
      setCancelError(friendlyErrorFor(error));
    } finally {
      setIsCancelling(false);
      cancellationInFlight.current = false;
    }
  };

  const handleSubmitReview = async (payload) => {
    if (reviewInFlight.current) return;
    reviewInFlight.current = true;
    setIsSubmittingReview(true);
    setReviewError(null);
    try {
      const created = await reviewService.createReview(serviceBookingId, payload);
      setExistingReview(created);
      setShowReviewForm(false);
      setSuccessMessage('Review submitted successfully.');
    } catch (error) {
      setReviewError(friendlyErrorFor(error));
    } finally {
      setIsSubmittingReview(false);
      reviewInFlight.current = false;
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading booking details..." />;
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

  const canCancel = CANCELLABLE_STATUSES.includes(booking.status);
  const canReview = booking.status === 'completed' && !existingReview;

  return (
    <div className="owner-booking-details-page">
      <Link to="/owner/service-bookings" className="pet-form__back-link">
        Back to Service Bookings
      </Link>

      {successMessage && (
        <p className="form-success" role="status">
          {successMessage}
        </p>
      )}

      <header className="appointment-details-page__header">
        <div className="appointment-details-page__title">
          <h2>{booking.serviceListingSnapshot?.title || 'Service Booking'}</h2>
          <BookingStatusBadge status={booking.status} />
        </div>
        <p className="appointment-details-page__id">{booking.serviceBookingId}</p>
      </header>

      <dl className="appointment-details-grid">
        <div>
          <dt>Pet</dt>
          <dd>{booking.petSnapshot?.name || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Provider</dt>
          <dd>{booking.providerProfileSnapshot?.businessName || 'Not provided'}</dd>
        </div>
        <div>
          <dt>Requested start</dt>
          <dd>{formatDateTime(booking.requestedStart)}</dd>
        </div>
        <div>
          <dt>Requested end</dt>
          <dd>{formatDateTime(booking.requestedEnd)}</dd>
        </div>
        {booking.price?.amount !== undefined && (
          <div>
            <dt>Price</dt>
            <dd>
              {booking.price.currency} {booking.price.amount}
            </dd>
          </div>
        )}
        {booking.ownerNotes && (
          <div>
            <dt>Notes</dt>
            <dd>{booking.ownerNotes}</dd>
          </div>
        )}
        {booking.rejectionReason && (
          <div>
            <dt>Rejection reason</dt>
            <dd>{booking.rejectionReason}</dd>
          </div>
        )}
        {booking.cancellationReason && (
          <div>
            <dt>Cancellation reason</dt>
            <dd>{booking.cancellationReason}</dd>
          </div>
        )}
      </dl>

      <div className="provider-booking-details-page__timeline">
        <h3>Timeline</h3>
        <BookingTimeline booking={booking} />
      </div>

      {canCancel && (
        <div className="pet-form__actions">
          <button type="button" className="btn btn--danger" onClick={handleCancelRequest}>
            Cancel Booking
          </button>
        </div>
      )}

      {booking.status === 'completed' && (
        <section className="service-details-page__reviews">
          <h3>Your Review</h3>
          {existingReview ? (
            <ReviewCard review={existingReview} />
          ) : canReview && !showReviewForm ? (
            <button type="button" className="btn btn--secondary" onClick={() => setShowReviewForm(true)}>
              Leave a Review
            </button>
          ) : canReview && showReviewForm ? (
            <ReviewForm
              onSubmit={handleSubmitReview}
              isSubmitting={isSubmittingReview}
              error={reviewError}
            />
          ) : null}
        </section>
      )}

      <ConfirmDialog
        isOpen={isCancelDialogOpen}
        title="Cancel booking?"
        message="This will cancel the booking. The provider will be notified."
        confirmLabel="Cancel Booking"
        cancelLabel="Keep Booking"
        processingLabel="Cancelling..."
        isProcessing={isCancelling}
        error={cancelError}
        onConfirm={handleCancelConfirm}
        onCancel={handleCancelDismiss}
      >
        <div className="form-field">
          <label htmlFor="service-booking-cancellation-reason">Cancellation reason</label>
          <textarea
            id="service-booking-cancellation-reason"
            rows={3}
            value={cancellationReason}
            onChange={(e) => setCancellationReason(e.target.value)}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
