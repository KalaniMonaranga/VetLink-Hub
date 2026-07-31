import { useId, useState } from 'react';
import { ErrorMessage } from '../common/ErrorMessage';
import { SUPPORTED_SPECIES_OPTIONS, ADOPTION_SEX_OPTIONS } from '../../config/marketplaceConstants';

const MAX_TEXT_LENGTH = 120;
const MAX_DESCRIPTION_LENGTH = 2000;
const MIN_DESCRIPTION_LENGTH = 20;

function buildInitialState(initialValues) {
  return {
    petName: initialValues?.petName || '',
    species: initialValues?.species || '',
    breed: initialValues?.breed || '',
    sex: initialValues?.sex || 'unknown',
    estimatedDateOfBirth: initialValues?.estimatedDateOfBirth
      ? String(initialValues.estimatedDateOfBirth).slice(0, 10)
      : '',
    colour: initialValues?.colour || '',
    description: initialValues?.description || '',
    vaccinationSummary: initialValues?.vaccinationSummary || '',
    healthNotes: initialValues?.healthNotes || '',
    temperament: initialValues?.temperament || '',
    specialCareNeeds: initialValues?.specialCareNeeds || '',
    adoptionFeeAmount:
      initialValues?.adoptionFee?.amount !== undefined && initialValues.adoptionFee.amount !== null
        ? String(initialValues.adoptionFee.amount)
        : '0',
    adoptionFeeCurrency: initialValues?.adoptionFee?.currency || 'LKR',
    city: initialValues?.location?.city || '',
    district: initialValues?.location?.district || '',
    imageUrl: initialValues?.images?.[0]?.url || '',
  };
}

export function AdoptionListingForm({ initialValues, onSubmit, isSubmitting, submitLabel, error, onCancel }) {
  const formId = useId();
  const [fields, setFields] = useState(() => buildInitialState(initialValues));
  const [fieldErrors, setFieldErrors] = useState({});

  const updateField = (field, value) => {
    setFields((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validate = () => {
    const errors = {};

    if (!fields.petName.trim()) {
      errors.petName = 'Pet name is required';
    } else if (fields.petName.trim().length > MAX_TEXT_LENGTH) {
      errors.petName = `Must be ${MAX_TEXT_LENGTH} characters or fewer`;
    }

    if (!fields.species) {
      errors.species = 'Species is required';
    }

    if (!fields.description.trim() || fields.description.trim().length < MIN_DESCRIPTION_LENGTH) {
      errors.description = `Description must be at least ${MIN_DESCRIPTION_LENGTH} characters`;
    } else if (fields.description.trim().length > MAX_DESCRIPTION_LENGTH) {
      errors.description = `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer`;
    }

    if (!fields.city.trim()) {
      errors.city = 'City is required';
    }

    const feeValue = Number(fields.adoptionFeeAmount);
    if (fields.adoptionFeeAmount === '' || Number.isNaN(feeValue) || feeValue < 0) {
      errors.adoptionFeeAmount = 'Adoption fee must be a number of 0 or more';
    }

    if (fields.estimatedDateOfBirth) {
      const parsed = new Date(fields.estimatedDateOfBirth);
      if (Number.isNaN(parsed.getTime())) {
        errors.estimatedDateOfBirth = 'Enter a valid date';
      } else if (parsed > new Date()) {
        errors.estimatedDateOfBirth = 'Date of birth cannot be in the future';
      }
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
      petName: fields.petName.trim(),
      species: fields.species,
      breed: fields.breed.trim(),
      sex: fields.sex,
      colour: fields.colour.trim(),
      description: fields.description.trim(),
      vaccinationSummary: fields.vaccinationSummary.trim(),
      healthNotes: fields.healthNotes.trim(),
      temperament: fields.temperament.trim(),
      specialCareNeeds: fields.specialCareNeeds.trim(),
      adoptionFee: {
        amount: Number(fields.adoptionFeeAmount),
        currency: fields.adoptionFeeCurrency.trim() || 'LKR',
      },
      location: {
        city: fields.city.trim(),
        district: fields.district.trim(),
      },
    };

    if (fields.estimatedDateOfBirth) {
      payload.estimatedDateOfBirth = fields.estimatedDateOfBirth;
    }

    payload.images = fields.imageUrl.trim() ? [{ url: fields.imageUrl.trim() }] : [];

    onSubmit(payload);
  };

  return (
    <form className="pet-form" onSubmit={handleSubmit} noValidate>
      {error && (
        <ErrorMessage message={error.message} details={error.details} requestId={error.requestId} />
      )}

      <fieldset className="pet-form__section">
        <legend>Pet Information</legend>
        <div className="pet-form__grid">
          <div className="form-field">
            <label htmlFor={`${formId}-petName`}>Pet name</label>
            <input
              id={`${formId}-petName`}
              type="text"
              value={fields.petName}
              onChange={(e) => updateField('petName', e.target.value)}
              maxLength={MAX_TEXT_LENGTH}
              aria-invalid={Boolean(fieldErrors.petName)}
              required
            />
            {fieldErrors.petName && <span className="form-field__error">{fieldErrors.petName}</span>}
          </div>

          <div className="form-field">
            <label htmlFor={`${formId}-species`}>Species</label>
            <select
              id={`${formId}-species`}
              value={fields.species}
              onChange={(e) => updateField('species', e.target.value)}
              aria-invalid={Boolean(fieldErrors.species)}
              required
            >
              <option value="" disabled>
                Select species
              </option>
              {SUPPORTED_SPECIES_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {fieldErrors.species && <span className="form-field__error">{fieldErrors.species}</span>}
          </div>

          <div className="form-field">
            <label htmlFor={`${formId}-breed`}>Breed</label>
            <input
              id={`${formId}-breed`}
              type="text"
              value={fields.breed}
              onChange={(e) => updateField('breed', e.target.value)}
              maxLength={MAX_TEXT_LENGTH}
            />
          </div>

          <div className="form-field">
            <label htmlFor={`${formId}-sex`}>Sex</label>
            <select id={`${formId}-sex`} value={fields.sex} onChange={(e) => updateField('sex', e.target.value)}>
              {ADOPTION_SEX_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor={`${formId}-dob`}>Estimated date of birth</label>
            <input
              id={`${formId}-dob`}
              type="date"
              value={fields.estimatedDateOfBirth}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => updateField('estimatedDateOfBirth', e.target.value)}
              aria-invalid={Boolean(fieldErrors.estimatedDateOfBirth)}
            />
            {fieldErrors.estimatedDateOfBirth && (
              <span className="form-field__error">{fieldErrors.estimatedDateOfBirth}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor={`${formId}-colour`}>Colour</label>
            <input
              id={`${formId}-colour`}
              type="text"
              value={fields.colour}
              onChange={(e) => updateField('colour', e.target.value)}
              maxLength={MAX_TEXT_LENGTH}
            />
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
            required
          />
          {fieldErrors.description && <span className="form-field__error">{fieldErrors.description}</span>}
        </div>
      </fieldset>

      <fieldset className="pet-form__section">
        <legend>Health and Temperament</legend>
        <p className="pet-form__notice">
          Only include health information that has been recorded by a veterinarian or is directly known.
        </p>
        <div className="form-field">
          <label htmlFor={`${formId}-vaccination`}>Vaccination summary</label>
          <textarea
            id={`${formId}-vaccination`}
            rows={2}
            value={fields.vaccinationSummary}
            onChange={(e) => updateField('vaccinationSummary', e.target.value)}
            maxLength={500}
          />
        </div>
        <div className="form-field">
          <label htmlFor={`${formId}-health`}>Health notes</label>
          <textarea
            id={`${formId}-health`}
            rows={2}
            value={fields.healthNotes}
            onChange={(e) => updateField('healthNotes', e.target.value)}
            maxLength={500}
          />
        </div>
        <div className="form-field">
          <label htmlFor={`${formId}-temperament`}>Temperament</label>
          <textarea
            id={`${formId}-temperament`}
            rows={2}
            value={fields.temperament}
            onChange={(e) => updateField('temperament', e.target.value)}
            maxLength={500}
          />
        </div>
        <div className="form-field">
          <label htmlFor={`${formId}-care`}>Special care needs</label>
          <textarea
            id={`${formId}-care`}
            rows={2}
            value={fields.specialCareNeeds}
            onChange={(e) => updateField('specialCareNeeds', e.target.value)}
            maxLength={500}
          />
        </div>
      </fieldset>

      <fieldset className="pet-form__section">
        <legend>Adoption Fee and Location</legend>
        <div className="pet-form__grid">
          <div className="form-field">
            <label htmlFor={`${formId}-fee`}>Adoption fee</label>
            <input
              id={`${formId}-fee`}
              type="number"
              min="0"
              step="0.01"
              value={fields.adoptionFeeAmount}
              onChange={(e) => updateField('adoptionFeeAmount', e.target.value)}
              aria-invalid={Boolean(fieldErrors.adoptionFeeAmount)}
            />
            {fieldErrors.adoptionFeeAmount && (
              <span className="form-field__error">{fieldErrors.adoptionFeeAmount}</span>
            )}
          </div>
          <div className="form-field">
            <label htmlFor={`${formId}-fee-currency`}>Currency</label>
            <input
              id={`${formId}-fee-currency`}
              type="text"
              value={fields.adoptionFeeCurrency}
              onChange={(e) => updateField('adoptionFeeCurrency', e.target.value)}
              maxLength={3}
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
        </div>
      </fieldset>

      <fieldset className="pet-form__section">
        <legend>Image (optional)</legend>
        <p className="pet-form__notice">Provide a direct image URL. Image uploads are not supported yet.</p>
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
