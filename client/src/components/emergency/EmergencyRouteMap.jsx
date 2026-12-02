import { useEffect } from 'react';
import { Polyline, useMap } from 'react-leaflet';
import { BaseMap } from '../maps/BaseMap';
import { LocationMarker } from '../maps/LocationMarker';
import { ClinicMapMarker } from '../clinics/ClinicMapMarker';

function FitBoundsToRoute({ ownerPosition, clinicPosition }) {
  const map = useMap();

  useEffect(() => {
    const points = [ownerPosition, clinicPosition].filter(Boolean);
    if (points.length === 0) return;

    if (points.length === 1) {
      map.setView(points[0], map.getZoom());
      return;
    }

    map.fitBounds(points, { padding: [40, 40] });
  }, [map, ownerPosition, clinicPosition]);

  return null;
}

export function EmergencyRouteMap({ ownerPosition, clinic, height = 500 }) {
  const clinicPosition = clinic
    ? [clinic.location.coordinates[1], clinic.location.coordinates[0]]
    : null;

  return (
    <BaseMap center={ownerPosition || clinicPosition} height={height} className="emergency-route-map">
      <FitBoundsToRoute ownerPosition={ownerPosition} clinicPosition={clinicPosition} />

      {ownerPosition && <LocationMarker position={ownerPosition} popupText="Emergency location" />}

      {clinic && (
        <ClinicMapMarker clinic={clinic} isSelected onSelect={() => {}} />
      )}

      {ownerPosition && clinicPosition && (
        <Polyline positions={[ownerPosition, clinicPosition]} pathOptions={{ color: '#cf222e', dashArray: '6 6' }} />
      )}
    </BaseMap>
  );
}
