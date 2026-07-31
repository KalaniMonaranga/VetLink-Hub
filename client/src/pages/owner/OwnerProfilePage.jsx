import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ownerService } from '../../services/ownerService';
import { ROLE_LABELS } from '../../config/roles';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { StatusBadge } from '../../components/common/StatusBadge';

const EMPTY_ADDRESS = {
  addressLine1: '',
  addressLine2: '',
  city: '',
  district: '',
  postalCode: '',
  country: '',
};

const EMPTY_EMERGENCY_CONTACT = {
  name: '',
  relationship: '',
  phone: '',
};

const EMPTY_NOTIFICATION_PREFERENCES = {
  vaccinationReminders: true,
  medicationReminders: true,
  appointmentReminders: true,
  emailNotifications: true,
};

const NOTIFICATION_LABELS = {
  vaccinationReminders: 'Vaccination reminders',
  medicationReminders: 'Medication reminders',
  appointmentReminders: 'Appointment reminders',
  emailNotifications: 'Email notifications',
};

const MAX_FIELD_LENGTH = 120;

function buildFormState(owner) {
  return {
    address: { ...EMPTY_ADDRESS, ...(owner?.address || {}) },
    emergencyContact: { ...EMPTY_EMERGENCY_CONTACT, ...(owner?.emergencyContact || {}) },
    notificationPreferences: {
      ...EMPTY_NOTIFICATION_PREFERENCES,
      ...(owner?.notificationPreferences || {}),
    },
  };
}

function displayOrFallback(value) {
  return value && String(value).trim() ? value : 'Not provided';
}

export function OwnerProfilePage() {
  const { user } = useAuth();

  const [owner, setOwner] = useState(null);
  const [formState, setFormState] = useState(buildFormState(null));
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState('');

  const loadProfile = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const ownerProfile = await ownerService.getOwnerProfile();
      setOwner(ownerProfile);
      setFormState(buildFormState(ownerProfile));
    } catch (error) {
      setLoadError(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleEditStart = () => {
    setFormState(buildFormState(owner));
    setFieldErrors({});
    setSaveError(null);
    setSuccessMessage('');
    setIsEditing(true);
  };

  const handleCancel = () => {
    setFormState(buildFormState(owner));
    setFieldErrors({});
    setSaveError(null);
    setIsEditing(false);
  };

  const handleAddressChange = (field, value) => {
    setFormState((prev) => ({ ...prev, address: { ...prev.address, [field]: value } }));
  };

  const handleEmergencyContactChange = (field, value) => {
    setFormState((prev) => ({
      ...prev,
      emergencyContact: { ...prev.emergencyContact, [field]: value },
    }));
  };

  const handleNotificationToggle = (field) => {
    setFormState((prev) => ({
      ...prev,
      notificationPreferences: {
        ...prev.notificationPreferences,
        [field]: !prev.notificationPreferences[field],
      },
    }));
  };

  const validate = () => {
    const errors = {};

    Object.entries(formState.address).forEach(([field, value]) => {
      if (value && value.length > MAX_FIELD_LENGTH) {
        errors[`address.${field}`] = `Must be ${MAX_FIELD_LENGTH} characters or fewer`;
      }
    });

    Object.entries(formState.emergencyContact).forEach(([field, value]) => {
      if (value && value.length > MAX_FIELD_LENGTH) {
        errors[`emergencyContact.${field}`] = `Must be ${MAX_FIELD_LENGTH} characters or fewer`;
      }
    });

    const emergencyPhone = formState.emergencyContact.phone.trim();
    if (emergencyPhone && !/^[0-9+()\-\s]{6,20}$/.test(emergencyPhone)) {
      errors['emergencyContact.phone'] = 'Enter a valid phone number';
    }

    return errors;
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (isSaving) return;

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const trimmedAddress = Object.fromEntries(
      Object.entries(formState.address).map(([key, value]) => [key, value.trim()])
    );
    const trimmedEmergencyContact = Object.fromEntries(
      Object.entries(formState.emergencyContact).map(([key, value]) => [key, value.trim()])
    );

    const payload = {
      address: trimmedAddress,
      emergencyContact: trimmedEmergencyContact,
      notificationPreferences: { ...formState.notificationPreferences },
    };

    setIsSaving(true);
    setSaveError(null);
    try {
      const updatedOwner = await ownerService.updateOwnerProfile(payload);
      setOwner(updatedOwner);
      setFormState(buildFormState(updatedOwner));
      setIsEditing(false);
      setSuccessMessage('Profile updated successfully.');
    } catch (error) {
      setSaveError(error);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading your profile..." />;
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

  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ');
  const roleLabel = ROLE_LABELS[user?.role] || 'Pet Owner';

  return (
    <div className="owner-profile">
      <div className="owner-profile__header">
        <div>
          <h2>My Profile</h2>
          <p>View your account details and manage your contact preferences.</p>
        </div>
        {!isEditing && (
          <button type="button" className="btn btn--primary" onClick={handleEditStart}>
            Edit Profile
          </button>
        )}
      </div>

      {successMessage && (
        <p className="form-success" role="status">
          {successMessage}
        </p>
      )}

      <section className="owner-profile__section" aria-labelledby="account-information-heading">
        <h3 id="account-information-heading">Account Information</h3>
        <p className="owner-profile__section-note">
          Name, email and phone are managed through your account and cannot currently be edited
          from this page.
        </p>

        <div className="profile-info-grid">
          <div className="profile-info-item">
            <span className="profile-info-item__label">Full name</span>
            <span className="profile-info-item__value">{displayOrFallback(fullName)}</span>
          </div>
          <div className="profile-info-item">
            <span className="profile-info-item__label">Email</span>
            <span className="profile-info-item__value">{displayOrFallback(user?.email)}</span>
          </div>
          <div className="profile-info-item">
            <span className="profile-info-item__label">Phone</span>
            <span className="profile-info-item__value">{displayOrFallback(user?.phone)}</span>
          </div>
          <div className="profile-info-item">
            <span className="profile-info-item__label">User ID</span>
            <span className="profile-info-item__value">{displayOrFallback(user?.userId)}</span>
          </div>
          <div className="profile-info-item">
            <span className="profile-info-item__label">Role</span>
            <span className="profile-info-item__value">{roleLabel}</span>
          </div>
          <div className="profile-info-item">
            <span className="profile-info-item__label">Account status</span>
            <span className="profile-info-item__value">
              <StatusBadge status={user?.accountStatus} />
            </span>
          </div>
        </div>
      </section>

      <form className="profile-form" onSubmit={handleSave}>
        {saveError && (
          <ErrorMessage
            message={saveError.message}
            details={saveError.details}
            requestId={saveError.requestId}
          />
        )}

        <fieldset className="owner-profile__section" disabled={!isEditing}>
          <legend>Address</legend>

          <div className="profile-form__grid">
            <div className="form-field">
              <label htmlFor="addressLine1">Address line 1</label>
              <input
                id="addressLine1"
                type="text"
                value={formState.address.addressLine1}
                onChange={(e) => handleAddressChange('addressLine1', e.target.value)}
                maxLength={MAX_FIELD_LENGTH}
              />
              {fieldErrors['address.addressLine1'] && (
                <span className="form-field__error">{fieldErrors['address.addressLine1']}</span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="addressLine2">Address line 2</label>
              <input
                id="addressLine2"
                type="text"
                value={formState.address.addressLine2}
                onChange={(e) => handleAddressChange('addressLine2', e.target.value)}
                maxLength={MAX_FIELD_LENGTH}
              />
            </div>

            <div className="form-field">
              <label htmlFor="city">City</label>
              <input
                id="city"
                type="text"
                value={formState.address.city}
                onChange={(e) => handleAddressChange('city', e.target.value)}
                maxLength={MAX_FIELD_LENGTH}
              />
            </div>

            <div className="form-field">
              <label htmlFor="district">District</label>
              <input
                id="district"
                type="text"
                value={formState.address.district}
                onChange={(e) => handleAddressChange('district', e.target.value)}
                maxLength={MAX_FIELD_LENGTH}
              />
            </div>

            <div className="form-field">
              <label htmlFor="postalCode">Postal code</label>
              <input
                id="postalCode"
                type="text"
                value={formState.address.postalCode}
                onChange={(e) => handleAddressChange('postalCode', e.target.value)}
                maxLength={20}
              />
            </div>

            <div className="form-field">
              <label htmlFor="country">Country</label>
              <input
                id="country"
                type="text"
                placeholder="Sri Lanka"
                value={formState.address.country}
                onChange={(e) => handleAddressChange('country', e.target.value)}
                maxLength={MAX_FIELD_LENGTH}
              />
            </div>
          </div>
        </fieldset>

        <fieldset className="owner-profile__section" disabled={!isEditing}>
          <legend>Emergency Contact</legend>
          <p className="owner-profile__section-note">
            This information may be used if a veterinarian or clinic needs to reach someone
            urgently on your behalf.
          </p>

          <div className="profile-form__grid">
            <div className="form-field">
              <label htmlFor="emergencyName">Contact name</label>
              <input
                id="emergencyName"
                type="text"
                value={formState.emergencyContact.name}
                onChange={(e) => handleEmergencyContactChange('name', e.target.value)}
                maxLength={MAX_FIELD_LENGTH}
              />
            </div>

            <div className="form-field">
              <label htmlFor="emergencyRelationship">Relationship</label>
              <input
                id="emergencyRelationship"
                type="text"
                value={formState.emergencyContact.relationship}
                onChange={(e) => handleEmergencyContactChange('relationship', e.target.value)}
                maxLength={MAX_FIELD_LENGTH}
              />
            </div>

            <div className="form-field">
              <label htmlFor="emergencyPhone">Phone</label>
              <input
                id="emergencyPhone"
                type="tel"
                value={formState.emergencyContact.phone}
                onChange={(e) => handleEmergencyContactChange('phone', e.target.value)}
                maxLength={20}
              />
              {fieldErrors['emergencyContact.phone'] && (
                <span className="form-field__error">
                  {fieldErrors['emergencyContact.phone']}
                </span>
              )}
            </div>
          </div>
        </fieldset>

        <fieldset className="owner-profile__section" disabled={!isEditing}>
          <legend>Notification Preferences</legend>
          <p className="owner-profile__section-note">
            These settings only control which reminders are stored for your account.
          </p>

          <div className="profile-form__checkbox-list">
            {Object.entries(NOTIFICATION_LABELS).map(([field, label]) => (
              <label key={field} className="profile-form__checkbox" htmlFor={`pref-${field}`}>
                <input
                  id={`pref-${field}`}
                  type="checkbox"
                  checked={Boolean(formState.notificationPreferences[field])}
                  onChange={() => handleNotificationToggle(field)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {isEditing && (
          <div className="profile-form__actions">
            <button type="submit" className="btn btn--primary" disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={handleCancel}
              disabled={isSaving}
            >
              Cancel
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
