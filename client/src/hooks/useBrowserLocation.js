import { useCallback, useRef, useState } from 'react';

const GEOLOCATION_OPTIONS = { enableHighAccuracy: false, timeout: 10000, maximumAge: 0 };

function friendlyGeolocationError(error) {
  if (!navigator.geolocation) {
    return 'Your browser does not support automatic location detection. Enter it manually.';
  }
  if (error.code === error.PERMISSION_DENIED) {
    return 'Location permission was denied. Enter the location manually.';
  }
  if (error.code === error.POSITION_UNAVAILABLE) {
    return 'Your location could not be determined. Enter it manually.';
  }
  if (error.code === error.TIMEOUT) {
    return 'Location detection timed out. Try again or enter it manually.';
  }
  return 'Unable to determine your location. Enter it manually.';
}

/**
 * Wraps navigator.geolocation.getCurrentPosition. Never requests location
 * automatically — callers must invoke requestLocation() from a user
 * gesture (e.g. a "Use My Current Location" button) to avoid an
 * unsolicited permission prompt on page load.
 */
export function useBrowserLocation() {
  const [status, setStatus] = useState('idle');
  const [coords, setCoords] = useState(null);
  const [error, setError] = useState(null);
  const requestInFlight = useRef(false);

  const isSupported = typeof navigator !== 'undefined' && Boolean(navigator.geolocation);

  const requestLocation = useCallback(() => {
    if (requestInFlight.current) return;

    if (!isSupported) {
      setStatus('error');
      setError(friendlyGeolocationError({}));
      return;
    }

    requestInFlight.current = true;
    setStatus('loading');
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
        setStatus('success');
        requestInFlight.current = false;
      },
      (geoError) => {
        setError(friendlyGeolocationError(geoError));
        setStatus(geoError.code === geoError.PERMISSION_DENIED ? 'denied' : 'error');
        requestInFlight.current = false;
      },
      GEOLOCATION_OPTIONS
    );
  }, [isSupported]);

  const reset = useCallback(() => {
    setStatus('idle');
    setCoords(null);
    setError(null);
  }, []);

  return {
    isSupported,
    status,
    isLoading: status === 'loading',
    isDenied: status === 'denied',
    coords,
    error,
    requestLocation,
    reset,
  };
}
