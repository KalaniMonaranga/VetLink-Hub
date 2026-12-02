import { useEffect, useMemo, useRef } from 'react';
import { Marker, Popup } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { formatDistanceKm } from '../../utils/distanceUtils';
import { createClinicIcon } from '../maps/mapMarkerIcons';

export function ClinicMapMarker({ clinic, isSelected, onSelect }) {
  const markerRef = useRef(null);
  const [longitude, latitude] = clinic.location.coordinates;
  const icon = useMemo(() => createClinicIcon(), []);

  useEffect(() => {
    if (isSelected && markerRef.current) {
      markerRef.current.openPopup();
    }
  }, [isSelected]);

  return (
    <Marker
      position={[latitude, longitude]}
      ref={markerRef}
      icon={icon}
      eventHandlers={{
        click: () => onSelect(clinic.clinicId),
        mouseover: () => markerRef.current?.openPopup(),
        mouseout: () => {
          if (!isSelected) {
            markerRef.current?.closePopup();
          }
        },
      }}
    >
      <Popup>
        <div className="clinic-map-marker-popup">
          <p className="clinic-map-marker-popup__name">{clinic.name}</p>
          {formatDistanceKm(clinic.distanceKm) && <p>{formatDistanceKm(clinic.distanceKm)}</p>}
          <p>{clinic.isOpenNow ? 'Open' : 'Closed'}</p>
          {clinic.emergencyAvailable && <p>Emergency care available</p>}
          <Link to={`/owner/clinics/${clinic.clinicId}`}>View Clinic</Link>
        </div>
      </Popup>
    </Marker>
  );
}
