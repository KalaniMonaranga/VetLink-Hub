import { useMemo, useRef } from 'react';
import { Marker, Popup } from 'react-leaflet';

/**
 * A single map marker. When draggable and onPositionChange is provided,
 * dragging the pin reports the new [latitude, longitude] back to the
 * caller — used by LocationPicker for manual marker adjustment.
 */
export function LocationMarker({ position, draggable = false, onPositionChange, popupText }) {
  const markerRef = useRef(null);

  const eventHandlers = useMemo(
    () => ({
      dragend: () => {
        const marker = markerRef.current;
        if (!marker || !onPositionChange) return;
        const { lat, lng } = marker.getLatLng();
        onPositionChange({ latitude: lat, longitude: lng });
      },
    }),
    [onPositionChange]
  );

  if (!position) return null;

  return (
    <Marker
      position={position}
      draggable={draggable}
      eventHandlers={eventHandlers}
      ref={markerRef}
    >
      {popupText && <Popup>{popupText}</Popup>}
    </Marker>
  );
}
