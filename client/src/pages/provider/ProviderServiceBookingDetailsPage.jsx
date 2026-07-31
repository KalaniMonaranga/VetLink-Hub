import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { serviceBookingService } from '../../services/serviceBookingService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { BookingStatusBadge } from '../../components/marketplace/BookingStatusBadge';
import { BookingTimeline } from '../../components/marketplace/BookingTimeline';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Unable to process this action.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to manage this booking.',
    404: 'This booking was not found.',
    409: 'This booking can no longer be changed to that status.',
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

const ACTION_COPY = {
  accept: { title: 'Accept booking?', message: 'You will be confirming this booking request.', confirmLabel: 'Accept' },
  reject: { title: 'Reject booking?', message: 'This booking request will be rejected.', confirmLabel: 'Reject' },
  start: { title: 'Start service?', message: 'This will mark the service as in progress.', confirmLabel: 'Start' },
  complete: { title: 'Complete service?', message: 'This will mark the service as completed.', confirmLabel: 'Complete' },
  cancel: { title: 'Cancel booking?', message: 'This booking will be cancelled.', confirmLabel: 'Cancel Booking' },
};

export function ProviderServiceBookingDetailsPage() {
  const { serviceBookingId } = useParams();

  const [booking, setBooking] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [pendingAction, setPendingAction] = useState(null);
  const [reasonText, setReasonText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [actionError, setActionError] = useState(null);
  const actionInFlight = useRef(false);

  const loadBooking = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await serviceBookingService.getBookingForProvider(serviceBookingId);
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

  const requestAction = (action) => {
    setPendingAction(action);
    setReasonText('');
    setActionError(null);
  };

  const dismissAction = () => {
    if (isProcessing) return;
    setPendingAction(null);
    setActionError(null);
  };

  const confirmAction = async () => {
    if (!pendingAction || actionInFlight.current) return;

    if (pendingAction === 'reject' && !reasonText.trim()) {
      setActionError({ message: 'A rejection reason is required.' });
      return;
    }
    if (pendingAction === 'cancel' && !reasonText.trim()) {
      setActionError({ message: 'A cancellation reason is required.' });
      return;
    }

    actionInFlight.current = true;
    setIsProcessing(true);
    setActionError(null);
    try {
      let updated;
      if (pendingAction === 'accept') updated = await serviceBookingService.acceptBooking(serviceBookingId);
      if (pendingAction === 'reject')
        updated = await serviceBookingService.rejectBooking(serviceBookingId, reasonText.trim());
      if (pendingAction === 'start') updated = await serviceBookingService.startBooking(serviceBookingId);
      if (pendingAction === 'complete') updated = await serviceBookingService.completeBooking(serviceBookingId);
      if (pendingAction === 'cancel')
        updated = await serviceBookingService.cancelBookingAsProvider(serviceBookingId, reasonText.trim());

      setBooking(updated);
      setPendingAction(null);
    } catch (error) {
      setActionError(friendlyErrorFor(error));
    } finally {
      setIsProcessing(false);
      actionInFlight.current = false;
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

  return (
    <div className="provider-booking-details-page">
      <Link to="/provider/bookings" className="pet-form__back-link">
        Back to Service Bookings
      </Link>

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
          <dt>Owner contact</dt>
          <dd>{booking.ownerSnapshot?.phone || booking.ownerSnapshot?.email || 'Not shared'}</dd>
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
            <dt>Owner notes</dt>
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

      <div className="pet-form__actions">
        {booking.status === 'requested' && (
          <>
            <button type="button" className="btn btn--primary" onClick={() => requestAction('accept')}>
              Accept
            </button>
            <button type="button" className="btn btn--danger" onClick={() => requestAction('reject')}>
              Reject
            </button>
          </>
        )}
        {booking.status === 'accepted' && (
          <>
            <button type="button" className="btn btn--primary" onClick={() => requestAction('start')}>
              Start
            </button>
            <button type="button" className="btn btn--danger" onClick={() => requestAction('cancel')}>
              Cancel
            </button>
          </>
        )}
        {booking.status === 'in_progress' && (
          <button type="button" className="btn btn--primary" onClick={() => requestAction('complete')}>
            Complete
          </button>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(pendingAction)}
        title={pendingAction ? ACTION_COPY[pendingAction].title : ''}
        message={pendingAction ? ACTION_COPY[pendingAction].message : ''}
        confirmLabel={pendingAction ? ACTION_COPY[pendingAction].confirmLabel : 'Confirm'}
        isProcessing={isProcessing}
        error={actionError}
        onConfirm={confirmAction}
        onCancel={dismissAction}
      >
        {(pendingAction === 'reject' || pendingAction === 'cancel') && (
          <div className="form-field">
            <label htmlFor="booking-action-reason">
              {pendingAction === 'reject' ? 'Rejection reason' : 'Cancellation reason'}
            </label>
            <textarea
              id="booking-action-reason"
              rows={3}
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
            />
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
