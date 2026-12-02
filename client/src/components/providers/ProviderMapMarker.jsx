import { useEffect, useMemo, useRef } from 'react';
import { Marker, Popup, Circle } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { formatDistanceKm } from '../../utils/distanceUtils';
import { formatAvailabilityLabel } from '../../utils/providerLocationUtils';
import { createProviderIcon } from '../maps/mapMarkerIcons';

const MOBILE_SERVICE_RADIUS_KM = 15;

export function ProviderMapMarker({ provider, isSelected, onSelect }) {
  const markerRef = useRef(null);
  const [longitude, latitude] = provider.location.coordinates;
  const isMobile = provider.serviceListings?.some((listing) => listing.serviceLocation?.homeVisitAvailable);
  const icon = useMemo(() => createProviderIcon(provider.providerType), [provider.providerType]);

  useEffect(() => {
    if (isSelected && markerRef.current) {
      markerRef.current.openPopup();
    }
  }, [isSelected]);

  return (
    <>
      <Marker
        position={[latitude, longitude]}
        ref={markerRef}
        icon={icon}
        eventHandlers={{
          click: () => onSelect(provider.providerId),
          mouseover: () => markerRef.current?.openPopup(),
          mouseout: () => {
            if (!isSelected) {
              markerRef.current?.closePopup();
            }
          },
        }}
      >
        <Popup>
          <div className="provider-map-marker-popup">
            <p className="provider-map-marker-popup__name">{provider.businessName}</p>
            {formatDistanceKm(provider.distanceKm) && <p>{formatDistanceKm(provider.distanceKm)}</p>}
            <p>{formatAvailabilityLabel(provider.availabilityStatus)}</p>
            {provider.serviceListings?.length > 0 && (
              <ul>
                {provider.serviceListings.slice(0, 3).map((listing) => (
                  <li key={listing.serviceListingId}>{listing.title}</li>
                ))}
              </ul>
            )}
            <Link to={`/owner/providers/${provider.providerId}`}>View Provider</Link>
          </div>
        </Popup>
      </Marker>

      {isMobile && (
        <Circle
          center={[latitude, longitude]}
          radius={MOBILE_SERVICE_RADIUS_KM * 1000}
          pathOptions={{ color: '#0969da', fillOpacity: 0.05 }}
        />
      )}
    </>
  );
}
