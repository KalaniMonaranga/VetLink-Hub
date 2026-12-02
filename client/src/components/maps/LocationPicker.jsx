import { useId, useState } from 'react';
import { useMapEvents } from 'react-leaflet';
import { BaseMap } from './BaseMap';
import { LocationMarker } from './LocationMarker';
import { CurrentLocationButton } from './CurrentLocationButton';
import { AddressSearchForm } from './AddressSearchForm';
import {
  isValidLatitude,
  isValidLongitude,
  toGeoJsonPoint,
  formatCoordinate,
} from '../../utils/locationUtils';
import {
  MAP_DEFAULT_LATITUDE,
  MAP_DEFAULT_LONGITUDE,
  MAP_DEFAULT_ZOOM,
} from '../../config/env';

function ClickToPlace({ onSelect }) {
  useMapEvents({
    click: (event) => {
      onSelect({ latitude: event.latlng.lat, longitude: event.latlng.lng });
    },
  });
  return null;
}

/**
 * Full location-selection widget: click-to-place, draggable marker, manual
 * lat/lng entry, browser geolocation, optional address search, reset, and
 * an explicit confirm step. Reports the confirmed location as
 * { latitude, longitude, geoJson } via onLocationConfirmed.
 */
export function LocationPicker({
  initialLatitude,
  initialLongitude,
  onLocationConfirmed,
  mapZoom = MAP_DEFAULT_ZOOM,
  enableAddressSearch = true,
}) {
  const formId = useId();

  const initialHasCoords = isValidLatitude(initialLatitude) && isValidLongitude(initialLongitude);
  const [latitude, setLatitude] = useState(initialHasCoords ? String(initialLatitude) : '');
  const [longitude, setLongitude] = useState(initialHasCoords ? String(initialLongitude) : '');
  const [confirmed, setConfirmed] = useState(false);
  const [validationError, setValidationError] = useState('');

  const hasValidCoords = isValidLatitude(latitude) && isValidLongitude(longitude);
  const markerPosition = hasValidCoords ? [Number(latitude), Number(longitude)] : null;
  const mapCenter = markerPosition || [MAP_DEFAULT_LATITUDE, MAP_DEFAULT_LONGITUDE];

  const applyCoords = ({ latitude: lat, longitude: lng }) => {
    setLatitude(String(lat));
    setLongitude(String(lng));
    setConfirmed(false);
    setValidationError('');
  };

  const handleReset = () => {
    setLatitude('');
    setLongitude('');
    setConfirmed(false);
    setValidationError('');
  };

  const handleConfirm = () => {
    if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) {
      setValidationError('Enter a valid latitude (-90 to 90) and longitude (-180 to 180) before confirming.');
      return;
    }

    const geoJson = toGeoJsonPoint(latitude, longitude);
    setConfirmed(true);
    setValidationError('');
    onLocationConfirmed({
      latitude: Number(latitude),
      longitude: Number(longitude),
      geoJson,
    });
  };

  return (
    <div className="location-picker">
      <CurrentLocationButton onLocationDetected={applyCoords} />

      {enableAddressSearch && (
        <AddressSearchForm
          onResultSelected={(result) =>
            applyCoords({ latitude: result.latitude, longitude: result.longitude })
          }
        />
      )}

      <p className="location-picker__hint">Click the map or drag the marker to set the location manually.</p>

      <BaseMap center={mapCenter} zoom={mapZoom}>
        <ClickToPlace onSelect={applyCoords} />
        {markerPosition && (
          <LocationMarker position={markerPosition} draggable onPositionChange={applyCoords} />
        )}
      </BaseMap>

      <div className="location-picker__manual-entry">
        <div className="form-field">
          <label htmlFor={`${formId}-latitude`}>Latitude</label>
          <input
            id={`${formId}-latitude`}
            type="number"
            step="any"
            min="-90"
            max="90"
            value={latitude}
            onChange={(e) => {
              setLatitude(e.target.value);
              setConfirmed(false);
            }}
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
            value={longitude}
            onChange={(e) => {
              setLongitude(e.target.value);
              setConfirmed(false);
            }}
          />
        </div>
      </div>

      {hasValidCoords && (
        <p className="location-picker__selected">
          Selected: {formatCoordinate(latitude)}, {formatCoordinate(longitude)}
        </p>
      )}

      {validationError && (
        <p className="location-picker__status location-picker__status--error" role="alert">
          {validationError}
        </p>
      )}

      {confirmed && (
        <p className="location-picker__status" role="status">
          Location confirmed.
        </p>
      )}

      <div className="location-picker__actions">
        <button type="button" className="btn btn--tertiary" onClick={handleReset}>
          Reset
        </button>
        <button type="button" className="btn btn--primary" onClick={handleConfirm} disabled={!hasValidCoords}>
          Confirm Location
        </button>
      </div>
    </div>
  );
}
