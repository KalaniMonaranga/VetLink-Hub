import { useId, useState } from 'react';
import { ErrorMessage } from '../common/ErrorMessage';
import { LocationPicker } from '../maps/LocationPicker';
import { fromGeoJsonPoint } from '../../utils/locationUtils';
import {
  SERVICE_CATEGORY_OPTIONS,
  SUPPORTED_SPECIES_OPTIONS,
  PRICING_UNIT_OPTIONS,
} from '../../config/marketplaceConstants';

const MAX_TITLE_LENGTH = 120;
const MAX_DESCRIPTION_LENGTH = 2000;
const MIN_DESCRIPTION_LENGTH = 20;

function buildInitialState(initialValues) {
  return {
    title: initialValues?.title || '',
    category: initialValues?.category || '',
    description: initialValues?.description || '',
    supportedSpecies: initialValues?.supportedSpecies || [],
    priceAmount:
      initialValues?.price?.amount !== undefined && initialValues.price.amount !== null
        ? String(initialValues.price.amount)
        : '',
    priceCurrency: initialValues?.price?.currency || 'LKR',
    pricingUnit: initialValues?.price?.pricingUnit || 'fixed',
    durationMinutes:
      initialValues?.durationMinutes !== undefined && initialValues.durationMinutes !== null
        ? String(initialValues.durationMinutes)
        : '60',
    atProviderLocation: initialValues?.serviceLocation?.atProviderLocation ?? true,
    homeVisitAvailable: initialValues?.serviceLocation?.homeVisitAvailable ?? false,
    onlineAvailable: initialValues?.serviceLocation?.onlineAvailable ?? false,
    addressLine1: initialValues?.address?.addressLine1 || '',
    addressLine2: initialValues?.address?.addressLine2 || '',
    city: initialValues?.address?.city || '',
    district: initialValues?.address?.district || '',
    postalCode: initialValues?.address?.postalCode || '',
    country: initialValues?.address?.country || 'Sri Lanka',
    imageUrl: initialValues?.images?.[0]?.url || '',
    availabilityNotes: initialValues?.availabilityNotes || '',
  };
}

export function ServiceListingForm({ initialValues, onSubmit, isSubmitting, submitLabel, error, onCancel }) {
  const formId = useId();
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

  const toggleSpecies = (value) => {
    setFields((prev) => {
      const exists = prev.supportedSpecies.includes(value);
      return {
        ...prev,
        supportedSpecies: exists
          ? prev.supportedSpecies.filter((item) => item !== value)
          : [...prev.supportedSpecies, value],
      };
    });
  };

  const validate = () => {
    const errors = {};

    if (!fields.title.trim()) {
      errors.title = 'Title is required';
    } else if (fields.title.trim().length > MAX_TITLE_LENGTH) {
      errors.title = `Must be ${MAX_TITLE_LENGTH} characters or fewer`;
    }

    if (!fields.category) {
      errors.category = 'Category is required';
    }

    if (!fields.description.trim() || fields.description.trim().length < MIN_DESCRIPTION_LENGTH) {
      errors.description = `Description must be at least ${MIN_DESCRIPTION_LENGTH} characters`;
    } else if (fields.description.trim().length > MAX_DESCRIPTION_LENGTH) {
      errors.description = `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer`;
    }

    if (fields.supportedSpecies.length === 0) {
      errors.supportedSpecies = 'Select at least one supported species';
    }

    const priceValue = Number(fields.priceAmount);
    if (fields.priceAmount === '' || Number.isNaN(priceValue) || priceValue < 0) {
      errors.priceAmount = 'Price must be a number of 0 or more';
    }

    const durationValue = Number(fields.durationMinutes);
    if (
      fields.durationMinutes === '' ||
      !Number.isInteger(durationValue) ||
      durationValue <= 0
    ) {
      errors.durationMinutes = 'Duration must be a whole number of minutes greater than 0';
    }

    if (!fields.city.trim()) {
      errors.city = 'City is required';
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
      title: fields.title.trim(),
      category: fields.category,
      description: fields.description.trim(),
      supportedSpecies: fields.supportedSpecies,
      price: {
        amount: Number(fields.priceAmount),
        currency: fields.priceCurrency.trim() || 'LKR',
        pricingUnit: fields.pricingUnit,
      },
      durationMinutes: Number(fields.durationMinutes),
      serviceLocation: {
        atProviderLocation: fields.atProviderLocation,
        homeVisitAvailable: fields.homeVisitAvailable,
        onlineAvailable: fields.onlineAvailable,
      },
      address: {
        addressLine1: fields.addressLine1.trim(),
        addressLine2: fields.addressLine2.trim(),
        city: fields.city.trim(),
        district: fields.district.trim(),
        postalCode: fields.postalCode.trim(),
        country: fields.country.trim() || 'Sri Lanka',
      },
      availabilityNotes: fields.availabilityNotes.trim(),
    };

    if (location) {
      payload.location = { type: 'Point', coordinates: [location.longitude, location.latitude] };
    }

    if (fields.imageUrl.trim()) {
      payload.images = [{ url: fields.imageUrl.trim() }];
    } else {
      payload.images = [];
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
            <label htmlFor={`${formId}-title`}>Title</label>
            <input
              id={`${formId}-title`}
              type="text"
              value={fields.title}
              onChange={(e) => updateField('title', e.target.value)}
              maxLength={MAX_TITLE_LENGTH}
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={fieldErrors.title ? `${formId}-title-error` : undefined}
              required
            />
            {fieldErrors.title && (
              <span id={`${formId}-title-error`} className="form-field__error">
                {fieldErrors.title}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor={`${formId}-category`}>Category</label>
            <select
              id={`${formId}-category`}
              value={fields.category}
              onChange={(e) => updateField('category', e.target.value)}
              aria-invalid={Boolean(fieldErrors.category)}
              required
            >
              <option value="" disabled>
                Select category
              </option>
              {SERVICE_CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {fieldErrors.category && <span className="form-field__error">{fieldErrors.category}</span>}
          </div>
        </div>

        <div className="form-field">
          <label htmlFor={`${formId}-description`}>Description</label>
          <textarea
            id={`${formId}-description`}
            rows={5}
            value={fields.description}
            onChange={(e) => updateField('description', e.target.value)}
            maxLength={MAX_DESCRIPTION_LENGTH}
            aria-invalid={Boolean(fieldErrors.description)}
            aria-describedby={fieldErrors.description ? `${formId}-description-error` : undefined}
            required
          />
          {fieldErrors.description && (
            <span id={`${formId}-description-error`} className="form-field__error">
              {fieldErrors.description}
            </span>
          )}
        </div>

        <fieldset className="pet-form__section">
          <legend>Supported species</legend>
          <div className="checkbox-group" role="group" aria-label="Supported species">
            {SUPPORTED_SPECIES_OPTIONS.map((option) => (
              <label key={option.value} className="checkbox-group__item">
                <input
                  type="checkbox"
                  checked={fields.supportedSpecies.includes(option.value)}
                  onChange={() => toggleSpecies(option.value)}
                />
                {option.label}
              </label>
            ))}
          </div>
          {fieldErrors.supportedSpecies && (
            <span className="form-field__error">{fieldErrors.supportedSpecies}</span>
          )}
        </fieldset>
      </fieldset>

      <fieldset className="pet-form__section">
        <legend>Pricing and Duration</legend>
        <div className="pet-form__grid">
          <div className="form-field">
            <label htmlFor={`${formId}-price`}>Price</label>
            <input
              id={`${formId}-price`}
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={fields.priceAmount}
              onChange={(e) => updateField('priceAmount', e.target.value)}
              aria-invalid={Boolean(fieldErrors.priceAmount)}
              required
            />
            {fieldErrors.priceAmount && (
              <span className="form-field__error">{fieldErrors.priceAmount}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor={`${formId}-currency`}>Currency</label>
            <input
              id={`${formId}-currency`}
              type="text"
              value={fields.priceCurrency}
              onChange={(e) => updateField('priceCurrency', e.target.value)}
              maxLength={3}
            />
          </div>

          <div className="form-field">
            <label htmlFor={`${formId}-pricing-unit`}>Pricing unit</label>
            <select
              id={`${formId}-pricing-unit`}
              value={fields.pricingUnit}
              onChange={(e) => updateField('pricingUnit', e.target.value)}
            >
              {PRICING_UNIT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor={`${formId}-duration`}>Duration (minutes)</label>
            <input
              id={`${formId}-duration`}
              type="number"
              min="1"
              step="1"
              value={fields.durationMinutes}
              onChange={(e) => updateField('durationMinutes', e.target.value)}
              aria-invalid={Boolean(fieldErrors.durationMinutes)}
              required
            />
            {fieldErrors.durationMinutes && (
              <span className="form-field__error">{fieldErrors.durationMinutes}</span>
            )}
          </div>
        </div>
      </fieldset>

      <fieldset className="pet-form__section">
        <legend>Location</legend>
        <div className="checkbox-group" role="group" aria-label="Service location options">
          <label className="checkbox-group__item">
            <input
              type="checkbox"
              checked={fields.atProviderLocation}
              onChange={(e) => updateField('atProviderLocation', e.target.checked)}
            />
            At provider location
          </label>
          <label className="checkbox-group__item">
            <input
              type="checkbox"
              checked={fields.homeVisitAvailable}
              onChange={(e) => updateField('homeVisitAvailable', e.target.checked)}
            />
            Home visit available
          </label>
          <label className="checkbox-group__item">
            <input
              type="checkbox"
              checked={fields.onlineAvailable}
              onChange={(e) => updateField('onlineAvailable', e.target.checked)}
            />
            Online available
          </label>
        </div>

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
              aria-invalid={Boolean(fieldErrors.city)}
              required
            />
            {fieldErrors.city && <span className="form-field__error">{fieldErrors.city}</span>}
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

        <p className="pet-form__notice">
          Pin the service location on the map (optional but recommended for home-visit and
          at-provider-location services).
        </p>
        <LocationPicker
          initialLatitude={location?.latitude}
          initialLongitude={location?.longitude}
          onLocationConfirmed={({ latitude, longitude }) => setLocation({ latitude, longitude })}
        />
      </fieldset>

      <fieldset className="pet-form__section">
        <legend>Image (optional)</legend>
        <p className="pet-form__notice">
          Provide a direct image URL. Image uploads are not supported yet.
        </p>
        <div className="form-field">
          <label htmlFor={`${formId}-image`}>Image URL</label>
          <input
            id={`${formId}-image`}
            type="url"
            value={fields.imageUrl}
            onChange={(e) => updateField('imageUrl', e.target.value)}
            placeholder="https://example.com/photo.jpg"
          />
        </div>
      </fieldset>

      <fieldset className="pet-form__section">
        <legend>Availability notes (optional)</legend>
        <div className="form-field">
          <label htmlFor={`${formId}-availability-notes`}>Notes</label>
          <textarea
            id={`${formId}-availability-notes`}
            rows={3}
            value={fields.availabilityNotes}
            onChange={(e) => updateField('availabilityNotes', e.target.value)}
            maxLength={500}
          />
        </div>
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
