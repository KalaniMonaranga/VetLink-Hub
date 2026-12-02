import { useId, useState } from 'react';
import { useMapEvents } from 'react-leaflet';
import { BaseMap } from '../maps/BaseMap';
import { LocationMarker } from '../maps/LocationMarker';
import { CurrentLocationButton } from '../maps/CurrentLocationButton';
import { isValidLatitude, isValidLongitude } from '../../utils/locationUtils';

const LOW_ACCURACY_THRESHOLD_METERS = 100;

export function EmergencyLocationForm({ location, onLocationChange }) {
  const formId = useId();
  const [accuracyMeters, setAccuracyMeters] = useState(null);

  const hasValidCoords = isValidLatitude(location.latitude) && isValidLongitude(location.longitude);
  const markerPosition = hasValidCoords
    ? [Number(location.latitude), Number(location.longitude)]
    : null;

  const applyCoords = ({ latitude, longitude, accuracy }) => {
    onLocationChange({
      ...location,
      latitude: String(latitude),
      longitude: String(longitude),
    });
    setAccuracyMeters(typeof accuracy === 'number' ? accuracy : null);
  };

  const handleManualChange = (field, value) => {
    setAccuracyMeters(null);
    onLocationChange({ ...location, [field]: value });
  };

  return (
    <fieldset className="emergency-location-form">
      <legend>Location</legend>

      <p className="pet-form__notice">
        Your location is used to find nearby emergency veterinary clinics and support this
        emergency request. If location permission is denied, you can still select your location
        on the map or enter it manually below.
      </p>

      <CurrentLocationButton onLocationDetected={applyCoords} />

      {accuracyMeters !== null && accuracyMeters > LOW_ACCURACY_THRESHOLD_METERS && (
        <p className="emergency-location-status emergency-location-status--warning" role="status">
          Location accuracy is low (about {Math.round(accuracyMeters)}m). Consider confirming or
          adjusting the pin on the map before submitting.
        </p>
      )}

      <p className="pet-form__notice">Or select the location on the map, or enter it manually:</p>

      <BaseMap center={markerPosition || undefined} height={300}>
        <ClickToPlaceEmergencyMarker onSelect={applyCoords} />
        {markerPosition && (
          <LocationMarker position={markerPosition} draggable onPositionChange={applyCoords} />
        )}
      </BaseMap>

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

      {hasValidCoords && (
        <p className="emergency-location-status" role="status">
          Selected location: {location.latitude}, {location.longitude}
          {location.addressText ? ` (${location.addressText})` : ''}. Confirm this is correct
          before submitting your emergency request.
        </p>
      )}
    </fieldset>
  );
}

function ClickToPlaceEmergencyMarker({ onSelect }) {
  useMapEvents({
    click: (event) => {
      onSelect({ latitude: event.latlng.lat, longitude: event.latlng.lng });
    },
  });
  return null;
}
