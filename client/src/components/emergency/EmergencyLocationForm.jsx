import { useId, useState } from 'react';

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

export function EmergencyLocationForm({ location, onLocationChange }) {
  const formId = useId();
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionError, setDetectionError] = useState('');
  const [detectionStatus, setDetectionStatus] = useState('');

  const handleUseBrowserLocation = () => {
    if (isDetecting) return;

    if (!navigator.geolocation) {
      setDetectionError(friendlyGeolocationError({}));
      return;
    }

    setIsDetecting(true);
    setDetectionError('');
    setDetectionStatus('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        onLocationChange({
          latitude: String(position.coords.latitude),
          longitude: String(position.coords.longitude),
          addressText: location.addressText,
        });
        setDetectionStatus('Location detected.');
        setIsDetecting(false);
      },
      (error) => {
        setDetectionError(friendlyGeolocationError(error));
        setIsDetecting(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleManualChange = (field, value) => {
    onLocationChange({ ...location, [field]: value });
  };

  return (
    <fieldset className="emergency-location-form">
      <legend>Location</legend>

      <p className="pet-form__notice">
        Your location is used to find nearby emergency veterinary clinics and support this
        emergency request.
      </p>

      <button type="button" className="btn btn--secondary" onClick={handleUseBrowserLocation} disabled={isDetecting}>
        {isDetecting ? 'Detecting Location...' : 'Use Current Location'}
      </button>

      {detectionStatus && (
        <p className="emergency-location-status" role="status">
          {detectionStatus}
        </p>
      )}

      {detectionError && (
        <p className="emergency-location-status emergency-location-status--error" role="alert">
          {detectionError}
        </p>
      )}

      <p className="pet-form__notice">Or enter the location manually:</p>

      <div className="add-weight-form__grid">
        <div className="form-field">
          <label htmlFor={`${formId}-latitude`}>Latitude</label>
          <input
            id={`${formId}-latitude`}
            type="number"
            step="any"
            min="-90"
            max="90"
            value={location.latitude}
            onChange={(e) => handleManualChange('latitude', e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor={`${formId}-longitude`}>Longitude</label>
          <input
            id={`${formId}-longitude`}
            type="number"
            step="any"
            min="-180"
            max="180"
            value={location.longitude}
            onChange={(e) => handleManualChange('longitude', e.target.value)}
          />
        </div>
      </div>

      <div className="form-field">
        <label htmlFor={`${formId}-address`}>Address label (optional)</label>
        <input
          id={`${formId}-address`}
          type="text"
          value={location.addressText}
          onChange={(e) => handleManualChange('addressText', e.target.value)}
          placeholder="e.g. Near Main Street junction"
        />
      </div>
    </fieldset>
  );
}
