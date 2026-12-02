export function MapErrorFallback({ message, onRetry }) {
  return (
    <div className="map-error-fallback" role="alert">
      <p className="map-error-fallback__message">
        {message || 'The map could not be loaded. Please check your connection and try again.'}
      </p>
      {onRetry && (
        <button type="button" className="btn btn--secondary" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
