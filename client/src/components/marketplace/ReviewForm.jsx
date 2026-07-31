import { useState } from 'react';
import { ErrorMessage } from '../common/ErrorMessage';
import { RatingInput } from './RatingInput';

const MAX_TITLE_LENGTH = 120;
const MAX_COMMENT_LENGTH = 1000;

export function ReviewForm({ initialValues, onSubmit, isSubmitting, submitLabel = 'Submit Review', error }) {
  const [rating, setRating] = useState(initialValues?.rating || 0);
  const [title, setTitle] = useState(initialValues?.title || '');
  const [comment, setComment] = useState(initialValues?.comment || '');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const errors = {};
    if (!rating || rating < 1 || rating > 5) {
      errors.rating = 'Select a rating between 1 and 5';
    }
    if (comment.trim().length > MAX_COMMENT_LENGTH) {
      errors.comment = `Must be ${MAX_COMMENT_LENGTH} characters or fewer`;
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    onSubmit({
      rating,
      title: title.trim(),
      comment: comment.trim(),
    });
  };

  return (
    <form className="pet-form review-form" onSubmit={handleSubmit} noValidate>
      {error && <ErrorMessage message={error.message} details={error.details} requestId={error.requestId} />}

      <div className="form-field">
        <span id="review-rating-label">Rating</span>
        <RatingInput value={rating} onChange={setRating} disabled={isSubmitting} />
        {fieldErrors.rating && <span className="form-field__error">{fieldErrors.rating}</span>}
      </div>

      <div className="form-field">
        <label htmlFor="review-title">Title (optional)</label>
        <input
          id="review-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={MAX_TITLE_LENGTH}
          disabled={isSubmitting}
        />
      </div>

      <div className="form-field">
        <label htmlFor="review-comment">Comment (optional)</label>
        <textarea
          id="review-comment"
          rows={4}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={MAX_COMMENT_LENGTH}
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.comment)}
        />
        {fieldErrors.comment && <span className="form-field__error">{fieldErrors.comment}</span>}
      </div>

      <div className="pet-form__actions">
        <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
          {isSubmitting ? 'Submitting...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
