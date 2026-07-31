function formatDate(value) {
  if (!value) return 'Unknown date';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Unknown date';
  return parsed.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function ReviewCard({ review }) {
  return (
    <article className="review-card">
      <div className="review-card__header">
        <span className="review-card__rating" aria-label={`Rated ${review.rating} out of 5 stars`}>
          {'★'.repeat(review.rating)}
          {'☆'.repeat(Math.max(0, 5 - review.rating))}
          <span className="review-card__rating-text">({review.rating}/5)</span>
        </span>
        <span className="review-card__date">{formatDate(review.createdAt)}</span>
      </div>

      {review.title && <h4 className="review-card__title">{review.title}</h4>}
      {review.comment && <p className="review-card__comment">{review.comment}</p>}

      {review.providerResponse?.message && (
        <div className="review-card__response">
          <p className="review-card__response-label">Response from provider</p>
          <p className="review-card__response-message">{review.providerResponse.message}</p>
        </div>
      )}
    </article>
  );
}
