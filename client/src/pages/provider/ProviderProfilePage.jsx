import { useEffect, useState } from 'react';
import { providerService } from '../../services/providerService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LocationPicker } from '../../components/maps/LocationPicker';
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

export function ProviderProfilePage() {
  const [provider, setProvider] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [businessName, setBusinessName] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const loadProfile = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await providerService.getMyProviderProfile();
      setProvider(result);
      setBusinessName(result?.businessName || '');
      setDescription(result?.description || '');
      setLocation(fromGeoJsonPoint(result?.location));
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
      const payload = {
        businessName: businessName.trim(),
        description: description.trim(),
      };
      if (location) {
        payload.location = { type: 'Point', coordinates: [location.longitude, location.latitude] };
      }
      const updated = await providerService.updateMyProviderProfile(payload);
      setProvider(updated);
      setLocation(fromGeoJsonPoint(updated?.location));
      setSuccessMessage('Business profile updated successfully.');
    } catch (error) {
      setSaveError(friendlyErrorFor(error));
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading your business profile..." />;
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
    <div className="provider-profile-page">
      <div className="provider-bookings-page__header">
        <h2>Business Profile</h2>
        <p>Manage your public-facing business information.</p>
      </div>

      <div className="provider-profile-page__status">
        <span>Verification status:</span>
        <StatusBadge status={provider?.verificationStatus || 'pending'} />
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

        <div className="form-field">
          <label htmlFor="business-name">Business name</label>
          <input
            id="business-name"
            type="text"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            maxLength={150}
          />
        </div>

        <div className="form-field">
          <label htmlFor="business-description">Description</label>
          <textarea
            id="business-description"
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
          />
        </div>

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

        <div className="pet-form__actions">
          <button type="submit" className="btn btn--primary" disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
