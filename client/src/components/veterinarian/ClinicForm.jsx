import { useId, useState } from 'react';
import { ErrorMessage } from '../common/ErrorMessage';
import { LocationPicker } from '../maps/LocationPicker';
import { fromGeoJsonPoint } from '../../utils/locationUtils';
import { CLINIC_SERVICE_OPTIONS, CLINIC_SUPPORTED_SPECIES_OPTIONS } from '../../config/clinicConstants';

function buildInitialState(initialValues) {
  return {
    name: initialValues?.name || '',
    registrationNumber: initialValues?.registrationNumber || '',
    phone: initialValues?.phone || '',
    email: initialValues?.email || '',
    description: initialValues?.description || '',
    addressLine1: initialValues?.address?.addressLine1 || '',
    addressLine2: initialValues?.address?.addressLine2 || '',
    city: initialValues?.address?.city || '',
    district: initialValues?.address?.district || '',
    postalCode: initialValues?.address?.postalCode || '',
    country: initialValues?.address?.country || 'Sri Lanka',
    supportedSpecies: initialValues?.supportedSpecies || [],
    services: initialValues?.services || [],
  };
}

export function ClinicForm({ initialValues, onSubmit, isSubmitting, submitLabel, error, onCancel }) {
  const formId = useId();
  const isEditMode = Boolean(initialValues);
  const [fields, setFields] = useState(() => buildInitialState(initialValues));
  const [fieldErrors, setFieldErrors] = useState({});
  const [location, setLocation] = useState(() => fromGeoJsonPoint(initialValues?.location));

  const updateField = (field, value) => {
    setFields((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const toggleListValue = (field, value) => {
    setFields((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((item) => item !== value) : [...prev[field], value],
      };
    });
  };

  const validate = () => {
    const errors = {};

    if (!fields.name.trim()) {
      errors.name = 'Clinic name is required';
    }

    if (!isEditMode && !fields.registrationNumber.trim()) {
      errors.registrationNumber = 'Registration number is required';
    }

    return errors;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload = {
      name: fields.name.trim(),
      phone: fields.phone.trim(),
      email: fields.email.trim(),
      description: fields.description.trim(),
      address: {
        addressLine1: fields.addressLine1.trim(),
        addressLine2: fields.addressLine2.trim(),
        city: fields.city.trim(),
        district: fields.district.trim(),
        postalCode: fields.postalCode.trim(),
        country: fields.country.trim() || 'Sri Lanka',
      },
      supportedSpecies: fields.supportedSpecies,
      services: fields.services,
    };

    if (!isEditMode) {
      payload.registrationNumber = fields.registrationNumber.trim();
    }

    if (location) {
      payload.location = { type: 'Point', coordinates: [location.longitude, location.latitude] };
    }

    onSubmit(payload);
  };

  return (
    <form className="pet-form" onSubmit={handleSubmit} noValidate>
      {error && (
        <ErrorMessage message={error.message} details={error.details} requestId={error.requestId} />
      )}

      <fieldset className="pet-form__section">
        <legend>Basic Information</legend>
        <div className="pet-form__grid">
          <div className="form-field">
            <label htmlFor={`${formId}-name`}>Clinic name</label>
            <input
              id={`${formId}-name`}
              type="text"
              value={fields.name}
              onChange={(e) => updateField('name', e.target.value)}
              aria-invalid={Boolean(fieldErrors.name)}
              required
            />
            {fieldErrors.name && <span className="form-field__error">{fieldErrors.name}</span>}
          </div>

          <div className="form-field">
            <label htmlFor={`${formId}-registration-number`}>Registration number</label>
            <input
              id={`${formId}-registration-number`}
              type="text"
              value={fields.registrationNumber}
              onChange={(e) => updateField('registrationNumber', e.target.value)}
              aria-invalid={Boolean(fieldErrors.registrationNumber)}
              disabled={isEditMode}
              required={!isEditMode}
            />
            {fieldErrors.registrationNumber && (
              <span className="form-field__error">{fieldErrors.registrationNumber}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor={`${formId}-phone`}>Phone</label>
            <input
              id={`${formId}-phone`}
              type="tel"
              value={fields.phone}
              onChange={(e) => updateField('phone', e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor={`${formId}-email`}>Email</label>
            <input
              id={`${formId}-email`}
              type="email"
              value={fields.email}
              onChange={(e) => updateField('email', e.target.value)}
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor={`${formId}-description`}>Description</label>
          <textarea
            id={`${formId}-description`}
            rows={4}
            value={fields.description}
            onChange={(e) => updateField('description', e.target.value)}
            maxLength={2000}
          />
        </div>
      </fieldset>

      <fieldset className="pet-form__section">
        <legend>Supported species</legend>
        <div className="checkbox-group" role="group" aria-label="Supported species">
          {CLINIC_SUPPORTED_SPECIES_OPTIONS.map((option) => (
            <label key={option.value} className="checkbox-group__item">
              <input
                type="checkbox"
                checked={fields.supportedSpecies.includes(option.value)}
                onChange={() => toggleListValue('supportedSpecies', option.value)}
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="pet-form__section">
        <legend>Services offered</legend>
        <div className="checkbox-group" role="group" aria-label="Services offered">
          {CLINIC_SERVICE_OPTIONS.map((option) => (
            <label key={option.value} className="checkbox-group__item">
              <input
                type="checkbox"
                checked={fields.services.includes(option.value)}
                onChange={() => toggleListValue('services', option.value)}
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="pet-form__section">
        <legend>Address and Location</legend>
        <div className="pet-form__grid">
          <div className="form-field">
            <label htmlFor={`${formId}-address1`}>Address line 1</label>
            <input
              id={`${formId}-address1`}
              type="text"
              value={fields.addressLine1}
              onChange={(e) => updateField('addressLine1', e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor={`${formId}-address2`}>Address line 2</label>
            <input
              id={`${formId}-address2`}
              type="text"
              value={fields.addressLine2}
              onChange={(e) => updateField('addressLine2', e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor={`${formId}-city`}>City</label>
            <input
              id={`${formId}-city`}
              type="text"
              value={fields.city}
              onChange={(e) => updateField('city', e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor={`${formId}-district`}>District</label>
            <input
              id={`${formId}-district`}
              type="text"
              value={fields.district}
              onChange={(e) => updateField('district', e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor={`${formId}-postal`}>Postal code</label>
            <input
              id={`${formId}-postal`}
              type="text"
              value={fields.postalCode}
              onChange={(e) => updateField('postalCode', e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor={`${formId}-country`}>Country</label>
            <input
              id={`${formId}-country`}
              type="text"
              value={fields.country}
              onChange={(e) => updateField('country', e.target.value)}
            />
          </div>
        </div>

        <p className="pet-form__notice">Pin the clinic's location on the map so owners can find it nearby.</p>
        <LocationPicker
          initialLatitude={location?.latitude}
          initialLongitude={location?.longitude}
          onLocationConfirmed={({ latitude, longitude }) => setLocation({ latitude, longitude })}
        />
      </fieldset>

      <div className="pet-form__actions">
        <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn--secondary" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
