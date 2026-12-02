import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { BaseMap } from '../maps/BaseMap';
import { LocationMarker } from '../maps/LocationMarker';
import { ProviderMapMarker } from './ProviderMapMarker';

function FitBoundsToMarkers({ ownerPosition, providers }) {
  const map = useMap();

  useEffect(() => {
    const points = [
      ownerPosition,
      ...providers.map((provider) => {
        const [lng, lat] = provider.location.coordinates;
        return [lat, lng];
      }),
    ].filter(Boolean);

    if (points.length === 0) return;

    if (points.length === 1) {
      map.setView(points[0], map.getZoom());
      return;
    }

    map.fitBounds(points, { padding: [40, 40] });
  }, [map, ownerPosition, providers]);

  return null;
}

export function NearbyProviderMap({ ownerPosition, providers, selectedProviderId, onSelectProvider, height }) {
  return (
    <BaseMap center={ownerPosition} height={height} className="nearby-provider-map">
      <FitBoundsToMarkers ownerPosition={ownerPosition} providers={providers} />

      {ownerPosition && <LocationMarker position={ownerPosition} popupText="Your location" />}

      {providers.map((provider) => (
        <ProviderMapMarker
          key={provider.providerId}
          provider={provider}
          isSelected={provider.providerId === selectedProviderId}
          onSelect={onSelectProvider}
        />
      ))}
    </BaseMap>
  );
}
