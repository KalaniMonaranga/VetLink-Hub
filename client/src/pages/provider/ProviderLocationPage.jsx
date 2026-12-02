import { useEffect, useState } from 'react';
import { providerService } from '../../services/providerService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { LocationPicker } from '../../components/maps/LocationPicker';
import { ProviderLocationPrivacy } from '../../components/providers/ProviderLocationPrivacy';
import { fromGeoJsonPoint } from '../../utils/locationUtils';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Please review the highlighted fields.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access this profile.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Something went wrong on our end. Please try again.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

export function ProviderLocationPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [location, setLocation] = useState(null);
  const [locationVisibility, setLocationVisibility] = useState('exact');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const loadProfile = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await providerService.getMyProviderProfile();
      setLocation(fromGeoJsonPoint(result?.location));
      setLocationVisibility(result?.locationVisibility || 'exact');
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSave = async (event) => {
    event.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    setSaveError(null);
    setSuccessMessage('');
    try {
      const payload = { locationVisibility };
      if (location) {
        payload.location = { type: 'Point', coordinates: [location.longitude, location.latitude] };
      }
      const updated = await providerService.updateMyProviderProfile(payload);
      setLocation(fromGeoJsonPoint(updated?.location));
      setLocationVisibility(updated?.locationVisibility || 'exact');
      setSuccessMessage('Location settings saved successfully.');
    } catch (error) {
      setSaveError(friendlyErrorFor(error));
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading your location settings..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadProfile}
      />
    );
  }

  return (
    <div className="provider-location-page">
      <div className="provider-bookings-page__header">
        <h2>Business Location</h2>
        <p>Manage where your business appears on the map and who can see it.</p>
      </div>

      {successMessage && (
        <p className="form-success" role="status">
          {successMessage}
        </p>
      )}

      <form className="pet-form" onSubmit={handleSave} noValidate>
        {saveError && (
          <ErrorMessage message={saveError.message} details={saveError.details} requestId={saveError.requestId} />
        )}

        <fieldset>
          <legend>Business Location</legend>
          <p className="pet-form__notice">
            Set your business location so nearby owners can find you on the map.
          </p>
          <LocationPicker
            initialLatitude={location?.latitude}
            initialLongitude={location?.longitude}
            onLocationConfirmed={({ latitude, longitude }) => setLocation({ latitude, longitude })}
          />
        </fieldset>

        <ProviderLocationPrivacy value={locationVisibility} onChange={setLocationVisibility} />

        <div className="pet-form__actions">
          <button type="submit" className="btn btn--primary" disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save Location Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
