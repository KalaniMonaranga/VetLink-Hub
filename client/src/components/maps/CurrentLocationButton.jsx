import { useEffect, useRef } from 'react';
import { useBrowserLocation } from '../../hooks/useBrowserLocation';

/**
 * "Use My Current Location" button. Only requests browser geolocation on
 * click — never automatically — per privacy guidance.
 */
export function CurrentLocationButton({ onLocationDetected, disabled = false }) {
  const { isSupported, isLoading, status, error, coords, requestLocation } = useBrowserLocation();
  // Notifies the caller exactly once per successful detection. onLocationDetected
  // is typically a fresh closure every render (callers rarely memoize it), so
  // depending on it directly would re-fire this effect — and, if the callback
  // updates state that changes it again, loop indefinitely.
  const notifiedCoordsRef = useRef(null);

  useEffect(() => {
    if (status === 'success' && coords && notifiedCoordsRef.current !== coords) {
      notifiedCoordsRef.current = coords;
      onLocationDetected(coords);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, coords]);

  return (
    <div className="current-location-button">
      <button
        type="button"
        className="btn btn--secondary"
        onClick={requestLocation}
        disabled={disabled || isLoading || !isSupported}
      >
        {isLoading ? 'Detecting location...' : 'Use My Current Location'}
      </button>

      {!isSupported && (
        <p className="current-location-button__status current-location-button__status--error" role="alert">
          Your browser does not support automatic location detection. Use the map or enter coordinates manually.
        </p>
      )}

      {isSupported && status === 'success' && (
        <p className="current-location-button__status" role="status">
          Location detected.
        </p>
      )}

      {isSupported && error && (
        <p className="current-location-button__status current-location-button__status--error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
