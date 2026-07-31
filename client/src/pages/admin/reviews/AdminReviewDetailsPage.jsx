import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminReviewService } from '../../../services/adminReviewService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { AdminDetailSection } from '../../../components/admin/AdminDetailSection';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Unable to process this action.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot moderate this review.',
    404: 'This review was not found.',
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

const ACTION_COPY = {
  hide: { title: 'Hide review?', message: 'This review will no longer be visible to the public.' },
  unhide: { title: 'Restore review?', message: 'This review will become visible to the public again.' },
  flag: { title: 'Flag review?', message: 'This review will be flagged for further attention.' },
};

export function AdminReviewDetailsPage() {
  const { reviewId } = useParams();

  const [review, setReview] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [pendingAction, setPendingAction] = useState(null);
  const [moderationReason, setModerationReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const loadReview = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminReviewService.getReview(reviewId);
      setReview(result);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reviewId]);

  const requestAction = (action) => {
    setPendingAction(action);
    setModerationReason('');
    setActionError(null);
  };

  const dismissAction = () => {
    if (isProcessing) return;
    setPendingAction(null);
    setActionError(null);
  };

  const confirmAction = async () => {
    if (!pendingAction || isProcessing) return;

    if ((pendingAction === 'hide' || pendingAction === 'flag') && !moderationReason.trim()) {
      setActionError({ message: 'A moderation reason is required.' });
      return;
    }

    setIsProcessing(true);
    setActionError(null);
    try {
      let updated;
      if (pendingAction === 'hide') {
        updated = await adminReviewService.hideReview(reviewId, moderationReason.trim());
        setSuccessMessage('Review hidden successfully.');
      } else if (pendingAction === 'unhide') {
        updated = await adminReviewService.unhideReview(reviewId);
        setSuccessMessage('Review restored successfully.');
      } else if (pendingAction === 'flag') {
        updated = await adminReviewService.flagReview(reviewId, moderationReason.trim());
        setSuccessMessage('Review flagged successfully.');
      }
      setReview(updated);
      setPendingAction(null);
    } catch (error) {
      setActionError(friendlyErrorFor(error));
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading review..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadReview}
      />
    );
  }

  return (
    <div className="admin-page">
      <Link to="/admin/reviews" className="pet-form__back-link">
        Back to Reviews
      </Link>

      {successMessage && (
        <p className="form-success" role="status">
          {successMessage}
        </p>
      )}

      <header className="admin-page-header">
        <div>
          <h2>{review.title || 'Review'}</h2>
          <p className="admin-page__id">{review.reviewId}</p>
        </div>
        <StatusBadge status={review.status} />
      </header>

      <AdminDetailSection
        title="Review Content"
        fields={[
          { label: 'Rating', value: `${review.rating}/5` },
          { label: 'Comment', value: review.comment },
        ]}
      />

      {review.providerResponse?.message && (
        <AdminDetailSection
          title="Provider Response"
          fields={[{ label: 'Response', value: review.providerResponse.message }]}
        />
      )}

      {review.moderationReason && (
        <AdminDetailSection
          title="Moderation History"
          fields={[{ label: 'Moderation Reason', value: review.moderationReason }]}
        />
      )}

      <div className="pet-form__actions">
        {review.status !== 'hidden' && (
          <button type="button" className="btn btn--danger" onClick={() => requestAction('hide')}>
            Hide Review
          </button>
        )}
        {review.status === 'hidden' && (
          <button type="button" className="btn btn--primary" onClick={() => requestAction('unhide')}>
            Restore Review
          </button>
        )}
        {review.status !== 'flagged' && (
          <button type="button" className="btn btn--secondary" onClick={() => requestAction('flag')}>
            Flag Review
          </button>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(pendingAction)}
        title={pendingAction ? ACTION_COPY[pendingAction].title : ''}
        message={pendingAction ? ACTION_COPY[pendingAction].message : ''}
        confirmLabel="Confirm"
        isProcessing={isProcessing}
        error={actionError}
        onConfirm={confirmAction}
        onCancel={dismissAction}
      >
        {(pendingAction === 'hide' || pendingAction === 'flag') && (
          <div className="form-field">
            <label htmlFor="review-moderation-reason">Moderation reason</label>
            <textarea
              id="review-moderation-reason"
              rows={3}
              value={moderationReason}
              onChange={(e) => setModerationReason(e.target.value)}
            />
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
