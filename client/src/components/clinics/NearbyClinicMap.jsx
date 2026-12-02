import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { BaseMap } from '../maps/BaseMap';
import { LocationMarker } from '../maps/LocationMarker';
import { ClinicMapMarker } from './ClinicMapMarker';

function FitBoundsToMarkers({ ownerPosition, clinics }) {
  const map = useMap();

  useEffect(() => {
    const points = [ownerPosition, ...clinics.map((clinic) => {
      const [lng, lat] = clinic.location.coordinates;
      return [lat, lng];
    })].filter(Boolean);

    if (points.length === 0) return;

    if (points.length === 1) {
      map.setView(points[0], map.getZoom());
      return;
    }

    map.fitBounds(points, { padding: [40, 40] });
  }, [map, ownerPosition, clinics]);

  return null;
}

export function NearbyClinicMap({ ownerPosition, clinics, selectedClinicId, onSelectClinic, height }) {
  return (
    <BaseMap center={ownerPosition} height={height} className="nearby-clinic-map">
      <FitBoundsToMarkers ownerPosition={ownerPosition} clinics={clinics} />

      {ownerPosition && <LocationMarker position={ownerPosition} popupText="Your location" />}

      {clinics.map((clinic) => (
        <ClinicMapMarker
          key={clinic.clinicId}
          clinic={clinic}
          isSelected={clinic.clinicId === selectedClinicId}
          onSelect={onSelectClinic}
        />
      ))}
    </BaseMap>
  );
}
