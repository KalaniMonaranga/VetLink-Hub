const RATING_VALUES = [1, 2, 3, 4, 5];

export function RatingInput({ value, onChange, disabled = false, name = 'rating' }) {
  return (
    <div className="rating-input" role="radiogroup" aria-label="Rating">
      {RATING_VALUES.map((ratingValue) => (
        <button
          key={ratingValue}
          type="button"
          role="radio"
          aria-checked={value === ratingValue}
          className={`rating-input__star${value >= ratingValue ? ' rating-input__star--filled' : ''}`}
          disabled={disabled}
          onClick={() => onChange(ratingValue)}
        >
          <span aria-hidden="true">&#9733;</span>
          <span className="sr-only">
            {ratingValue} star{ratingValue === 1 ? '' : 's'}
          </span>
        </button>
      ))}
      <input type="hidden" name={name} value={value || ''} />
    </div>
  );
}
