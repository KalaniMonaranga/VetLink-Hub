import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { reviewService } from '../../services/reviewService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { ReviewCard } from '../../components/marketplace/ReviewCard';
import { useReviewRealtime } from '../../hooks/useReviewRealtime';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Unable to submit your response.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access reviews.',
    404: 'This review was not found.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load reviews right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

export function ProviderReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [ratingFilter, setRatingFilter] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');

  const [respondingId, setRespondingId] = useState(null);
  const [responseText, setResponseText] = useState('');
  const [isResponding, setIsResponding] = useState(false);
  const [responseError, setResponseError] = useState(null);
  const responseInFlight = useRef(false);

  const loadReviews = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await reviewService.listReviewsForProvider();
      setReviews(Array.isArray(result) ? result : []);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  useReviewRealtime(
    useCallback(() => {
      loadReviews();
    }, [])
  );

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return null;
    const total = reviews.reduce((sum, review) => sum + review.rating, 0);
    return (total / reviews.length).toFixed(1);
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    let result = reviews;
    if (ratingFilter) {
      result = result.filter((review) => String(review.rating) === ratingFilter);
    }
    result = [...result].sort((a, b) => {
      const aDate = new Date(a.createdAt).getTime();
      const bDate = new Date(b.createdAt).getTime();
      return sortOrder === 'newest' ? bDate - aDate : aDate - bDate;
    });
    return result;
  }, [reviews, ratingFilter, sortOrder]);

  const startResponding = (reviewId) => {
    setRespondingId(reviewId);
    setResponseText('');
    setResponseError(null);
  };

  const cancelResponding = () => {
    if (isResponding) return;
    setRespondingId(null);
    setResponseError(null);
  };

  const submitResponse = async (reviewId) => {
    if (responseInFlight.current) return;
    if (!responseText.trim()) {
      setResponseError({ message: 'A response message is required.' });
      return;
    }
    responseInFlight.current = true;
    setIsResponding(true);
    setResponseError(null);
    try {
      const updated = await reviewService.respondToReview(reviewId, responseText.trim());
      setReviews((prev) => prev.map((review) => (review.reviewId === updated.reviewId ? updated : review)));
      setRespondingId(null);
    } catch (error) {
      setResponseError(friendlyErrorFor(error));
    } finally {
      setIsResponding(false);
      responseInFlight.current = false;
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading reviews..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadReviews}
      />
    );
  }

  return (
    <div className="provider-reviews-page">
      <div className="provider-bookings-page__header">
        <h2>Reviews</h2>
        <p>See feedback left by your customers.</p>
      </div>

      {reviews.length === 0 ? (
        <EmptyState title="No reviews yet" message="Reviews from your customers will appear here." />
      ) : (
        <>
          {averageRating && (
            <p className="provider-reviews-page__average">
              Average rating: <strong>{averageRating} / 5</strong> ({reviews.length} review
              {reviews.length === 1 ? '' : 's'})
            </p>
          )}

          <div className="marketplace-filters marketplace-filters--inline">
            <div className="form-field">
              <label htmlFor="review-rating-filter">Rating</label>
              <select
                id="review-rating-filter"
                value={ratingFilter}
                onChange={(e) => setRatingFilter(e.target.value)}
              >
                <option value="">All ratings</option>
                {[5, 4, 3, 2, 1].map((rating) => (
                  <option key={rating} value={rating}>
                    {rating} star{rating === 1 ? '' : 's'}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="review-sort">Sort by</label>
              <select id="review-sort" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </div>
          </div>

          {filteredReviews.length === 0 ? (
            <EmptyState title="No matching reviews" message="Try a different filter." />
          ) : (
            <div className="review-list">
              {filteredReviews.map((review) => (
                <div key={review.reviewId} className="review-list__item">
                  <ReviewCard review={review} />
                  {!review.providerResponse?.message && (
                    <div className="review-list__respond">
                      {respondingId === review.reviewId ? (
                        <div className="form-field">
                          {responseError && (
                            <ErrorMessage
                              message={responseError.message}
                              details={responseError.details}
                              requestId={responseError.requestId}
                            />
                          )}
                          <label htmlFor={`response-${review.reviewId}`}>Your response</label>
                          <textarea
                            id={`response-${review.reviewId}`}
                            rows={3}
                            value={responseText}
                            onChange={(e) => setResponseText(e.target.value)}
                            maxLength={1000}
                          />
                          <div className="pet-form__actions">
                            <button
                              type="button"
                              className="btn btn--primary"
                              disabled={isResponding}
                              onClick={() => submitResponse(review.reviewId)}
                            >
                              {isResponding ? 'Submitting...' : 'Submit Response'}
                            </button>
                            <button
                              type="button"
                              className="btn btn--secondary"
                              disabled={isResponding}
                              onClick={cancelResponding}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="btn btn--secondary"
                          onClick={() => startResponding(review.reviewId)}
                        >
                          Respond
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
