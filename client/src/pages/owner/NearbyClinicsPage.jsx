import { useCallback, useState } from 'react';
import { CurrentLocationButton } from '../../components/maps/CurrentLocationButton';
import { LocationPicker } from '../../components/maps/LocationPicker';
import { NearbyClinicMap } from '../../components/clinics/NearbyClinicMap';
import { NearbyClinicList } from '../../components/clinics/NearbyClinicList';
import { NearbyClinicFilters } from '../../components/clinics/NearbyClinicFilters';
import { NearbyClinicEmptyState } from '../../components/clinics/NearbyClinicEmptyState';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { clinicLocationService } from '../../services/clinicLocationService';
import { isValidLatitude, isValidLongitude } from '../../utils/locationUtils';
import { DEFAULT_RADIUS_KM } from '../../utils/distanceUtils';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: 'Please select a valid location before searching.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load nearby clinics. Please try again.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

export function NearbyClinicsPage() {
  const [showManualPicker, setShowManualPicker] = useState(false);
  const [location, setLocation] = useState(null);

  const [filters, setFilters] = useState({
    radiusKm: DEFAULT_RADIUS_KM,
    emergencyAvailable: false,
    openNow: false,
    is24Hours: false,
  });

  const [clinics, setClinics] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedClinicId, setSelectedClinicId] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);

  const hasValidLocation = Boolean(
    location && isValidLatitude(location.latitude) && isValidLongitude(location.longitude)
  );

  const handleLocationDetected = useCallback((coords) => {
    setLocation({ latitude: coords.latitude, longitude: coords.longitude });
    setShowManualPicker(false);
  }, []);

  const handleManualLocationConfirmed = ({ latitude, longitude }) => {
    setLocation({ latitude, longitude });
  };

  const runSearch = async () => {
    if (!hasValidLocation || isSearching) return;

    setIsSearching(true);
    setSearchError(null);
    setSelectedClinicId(null);

    try {
      const results = await clinicLocationService.searchNearbyClinics({
        latitude: location.latitude,
        longitude: location.longitude,
        radiusKm: filters.radiusKm,
        emergencyAvailable: filters.emergencyAvailable,
        openNow: filters.openNow,
        is24Hours: filters.is24Hours,
      });
      setClinics(Array.isArray(results) ? results : []);
      setHasSearched(true);
    } catch (error) {
      setSearchError(friendlyErrorFor(error));
    } finally {
      setIsSearching(false);
    }
  };

  const ownerPosition = hasValidLocation ? [location.latitude, location.longitude] : null;

  return (
    <div className="nearby-clinics-page">
      <div className="owner-emergency-page__header">
        <h2>Nearby Veterinary Clinics</h2>
        <p>Find approved veterinary clinics near you.</p>
      </div>

      <div className="nearby-clinics-page__location-controls">
        <CurrentLocationButton onLocationDetected={handleLocationDetected} />
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => setShowManualPicker((prev) => !prev)}
        >
          {showManualPicker ? 'Hide Manual Location' : 'Select Location Manually'}
        </button>
      </div>

      {showManualPicker && (
        <LocationPicker
          initialLatitude={location?.latitude}
          initialLongitude={location?.longitude}
          onLocationConfirmed={handleManualLocationConfirmed}
        />
      )}

      {hasValidLocation && (
        <p className="nearby-clinics-page__selected-location" role="status">
          Selected location: {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
        </p>
      )}

      <NearbyClinicFilters
        filters={filters}
        onFiltersChange={setFilters}
        onSubmit={runSearch}
        isSearching={isSearching}
        canSearch={hasValidLocation}
      />

      {searchError && (
        <ErrorMessage
          message={searchError.message}
          details={searchError.details}
          requestId={searchError.requestId}
          onRetry={runSearch}
        />
      )}

      {hasSearched && !searchError && (
        <>
          <p className="nearby-clinics-page__result-count" role="status">
            {clinics.length} {clinics.length === 1 ? 'clinic' : 'clinics'} found within{' '}
            {filters.radiusKm} km
          </p>

          {clinics.length === 0 ? (
            <NearbyClinicEmptyState
              radiusKm={filters.radiusKm}
              onIncreaseRadius={() => {
                const options = [5, 10, 25, 50, 100];
                const currentIndex = options.indexOf(filters.radiusKm);
                const nextRadius = options[Math.min(currentIndex + 1, options.length - 1)];
                setFilters((prev) => ({ ...prev, radiusKm: nextRadius }));
              }}
            />
          ) : (
            <div className="nearby-clinics-page__results">
              <NearbyClinicMap
                ownerPosition={ownerPosition}
                clinics={clinics}
                selectedClinicId={selectedClinicId}
                onSelectClinic={setSelectedClinicId}
                height={500}
              />
              <NearbyClinicList
                clinics={clinics}
                selectedClinicId={selectedClinicId}
                onSelectClinic={setSelectedClinicId}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
