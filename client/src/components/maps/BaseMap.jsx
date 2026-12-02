import { useState } from 'react';
import { MapContainer, TileLayer, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import './leafletIconFix.js';
import {
  MAP_TILE_URL,
  MAP_ATTRIBUTION,
  MAP_DEFAULT_LATITUDE,
  MAP_DEFAULT_LONGITUDE,
  MAP_DEFAULT_ZOOM,
} from '../../config/env';
import { MapErrorFallback } from './MapErrorFallback';

const DEFAULT_POSITION = [MAP_DEFAULT_LATITUDE, MAP_DEFAULT_LONGITUDE];

function TileErrorWatcher({ onTileError }) {
  useMapEvents({
    tileerror: () => onTileError(),
  });
  return null;
}

/**
 * Reusable Leaflet map shell: tile layer, attribution, loading/error state,
 * and a fixed-height mobile-responsive container. Child map layers
 * (markers, pickers) are passed as children so BaseMap stays generic.
 */
export function BaseMap({
  center = DEFAULT_POSITION,
  zoom = MAP_DEFAULT_ZOOM,
  height = 400,
  scrollWheelZoom = true,
  children,
  className = '',
}) {
  const [tileError, setTileError] = useState(false);
  const [tileLoaded, setTileLoaded] = useState(false);

  if (tileError) {
    return (
      <div className={`base-map base-map--error ${className}`} style={{ height }}>
        <MapErrorFallback
          message="Map tiles could not be loaded. Check your internet connection."
          onRetry={() => {
            setTileError(false);
            setTileLoaded(false);
          }}
        />
      </div>
    );
  }

  return (
    <div className={`base-map ${className}`} style={{ height }}>
      {!tileLoaded && (
        <div className="base-map__loading" role="status">
          Loading map...
        </div>
      )}
      <MapContainer
        center={center}
        zoom={zoom}
        className="base-map__container"
        scrollWheelZoom={scrollWheelZoom}
      >
        <TileLayer
          url={MAP_TILE_URL}
          attribution={MAP_ATTRIBUTION}
          eventHandlers={{
            load: () => setTileLoaded(true),
          }}
        />
        <TileErrorWatcher onTileError={() => setTileError(true)} />
        {children}
      </MapContainer>
    </div>
  );
}
