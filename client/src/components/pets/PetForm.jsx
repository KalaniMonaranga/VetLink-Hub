import { useId, useState } from 'react';
import { ErrorMessage } from '../common/ErrorMessage';

const SPECIES_OPTIONS = [
  { value: 'dog', label: 'Dog' },
  { value: 'cat', label: 'Cat' },
  { value: 'bird', label: 'Bird' },
  { value: 'rabbit', label: 'Rabbit' },
  { value: 'other', label: 'Other' },
];

const SEX_OPTIONS = [
  { value: 'unknown', label: 'Unknown' },
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
];

const WEIGHT_UNIT_OPTIONS = [
  { value: 'kg', label: 'kg' },
  { value: 'lb', label: 'lb' },
];

const MAX_TEXT_LENGTH = 120;

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function buildInitialTextState(initialValues) {
  return {
    name: initialValues?.name || '',
    species: initialValues?.species || '',
    breed: initialValues?.breed || '',
    sex: initialValues?.sex || 'unknown',
    dateOfBirth: initialValues?.dateOfBirth
      ? String(initialValues.dateOfBirth).slice(0, 10)
      : '',
    colour: initialValues?.colour || '',
    microchipNumber: initialValues?.microchipNumber || '',
    weightValue:
      initialValues?.weight?.value !== undefined && initialValues.weight.value !== null
        ? String(initialValues.weight.value)
        : '',
    weightUnit: initialValues?.weight?.unit || 'kg',
  };
}

function TagListField({ id, label, note, values, onChange, placeholder }) {
  const [draft, setDraft] = useState('');
  const errorId = `${id}-error`;
  const [duplicateWarning, setDuplicateWarning] = useState('');

  const handleAdd = () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      setDraft('');
      return;
    }

    const alreadyExists = values.some(
      (existing) => existing.toLowerCase() === trimmed.toLowerCase()
    );
    if (alreadyExists) {
      setDuplicateWarning(`"${trimmed}" is already in the list.`);
      setDraft('');
      return;
    }

    setDuplicateWarning('');
    onChange([...values, trimmed]);
    setDraft('');
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleAdd();
    }
  };

  const handleRemove = (index) => {
    onChange(values.filter((_, i) => i !== index));
  };

  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      {note && <p className="pet-form__notice">{note}</p>}

      <div className="pet-form__array-field">
        <input
          id={id}
          type="text"
          value={draft}
          placeholder={placeholder}
          maxLength={MAX_TEXT_LENGTH}
          onChange={(e) => {
            setDraft(e.target.value);
            setDuplicateWarning('');
          }}
          onKeyDown={handleKeyDown}
          aria-describedby={duplicateWarning ? errorId : undefined}
        />
        <button type="button" className="btn btn--secondary" onClick={handleAdd}>
          Add
        </button>
      </div>

      {duplicateWarning && (
        <span id={errorId} className="form-field__error">
          {duplicateWarning}
        </span>
      )}

      {values.length > 0 && (
        <ul className="pet-form__array-list">
          {values.map((value, index) => (
            <li key={`${value}-${index}`} className="pet-form__array-item">
              <span>{value}</span>
              <button
                type="button"
                className="pet-form__array-remove"
                onClick={() => handleRemove(index)}
                aria-label={`Remove ${value}`}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function PetForm({
  initialValues,
  onSubmit,
  isSubmitting,
  submitLabel,
  error,
  onCancel,
  mode = 'create',
}) {
  const formId = useId();
  const [textFields, setTextFields] = useState(() => buildInitialTextState(initialValues));
  const [allergies, setAllergies] = useState(initialValues?.ownerReportedAllergies || []);
  const [conditions, setConditions] = useState(initialValues?.ownerReportedConditions || []);
  const [fieldErrors, setFieldErrors] = useState({});

  const updateField = (field, value) => {
    setTextFields((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validate = () => {
    const errors = {};

    if (!textFields.name.trim()) {
      errors.name = 'Pet name is required';
    } else if (textFields.name.trim().length > MAX_TEXT_LENGTH) {
      errors.name = `Must be ${MAX_TEXT_LENGTH} characters or fewer`;
    }

    if (!textFields.species) {
      errors.species = 'Species is required';
    }

    if (textFields.breed.trim().length > MAX_TEXT_LENGTH) {
      errors.breed = `Must be ${MAX_TEXT_LENGTH} characters or fewer`;
    }

    if (textFields.colour.trim().length > MAX_TEXT_LENGTH) {
      errors.colour = `Must be ${MAX_TEXT_LENGTH} characters or fewer`;
    }

    if (textFields.dateOfBirth) {
      const parsed = new Date(textFields.dateOfBirth);
      if (Number.isNaN(parsed.getTime())) {
        errors.dateOfBirth = 'Enter a valid date';
      } else if (parsed > new Date()) {
        errors.dateOfBirth = 'Date of birth cannot be in the future';
      }
    }

    if (textFields.weightValue) {
      const numericWeight = Number(textFields.weightValue);
      if (Number.isNaN(numericWeight) || numericWeight <= 0) {
        errors.weightValue = 'Weight must be a number greater than zero';
      }
    }

    return errors;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const payload = {
      name: textFields.name.trim(),
      species: textFields.species,
      sex: textFields.sex,
      breed: textFields.breed.trim(),
      colour: textFields.colour.trim(),
      microchipNumber: textFields.microchipNumber.trim(),
      ownerReportedAllergies: allergies,
      ownerReportedConditions: conditions,
    };

    if (textFields.dateOfBirth) {
      payload.dateOfBirth = textFields.dateOfBirth;
    }

    if (textFields.weightValue) {
      payload.weight = {
        value: Number(textFields.weightValue),
        unit: textFields.weightUnit,
      };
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
            <label htmlFor={`${formId}-name`}>Pet name</label>
            <input
              id={`${formId}-name`}
              type="text"
              value={textFields.name}
              onChange={(e) => updateField('name', e.target.value)}
              maxLength={MAX_TEXT_LENGTH}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? `${formId}-name-error` : undefined}
              required
            />
            {fieldErrors.name && (
              <span id={`${formId}-name-error`} className="form-field__error">
                {fieldErrors.name}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor={`${formId}-species`}>Species</label>
            <select
              id={`${formId}-species`}
              value={textFields.species}
              onChange={(e) => updateField('species', e.target.value)}
              aria-invalid={Boolean(fieldErrors.species)}
              aria-describedby={fieldErrors.species ? `${formId}-species-error` : undefined}
              required
            >
              <option value="" disabled>
                Select species
              </option>
              {SPECIES_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {fieldErrors.species && (
              <span id={`${formId}-species-error`} className="form-field__error">
                {fieldErrors.species}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor={`${formId}-breed`}>Breed</label>
            <input
              id={`${formId}-breed`}
              type="text"
              value={textFields.breed}
              onChange={(e) => updateField('breed', e.target.value)}
              maxLength={MAX_TEXT_LENGTH}
              aria-invalid={Boolean(fieldErrors.breed)}
              aria-describedby={fieldErrors.breed ? `${formId}-breed-error` : undefined}
            />
            {fieldErrors.breed && (
              <span id={`${formId}-breed-error`} className="form-field__error">
                {fieldErrors.breed}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor={`${formId}-sex`}>Sex</label>
            <select
              id={`${formId}-sex`}
              value={textFields.sex}
              onChange={(e) => updateField('sex', e.target.value)}
            >
              {SEX_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor={`${formId}-dob`}>Date of birth</label>
            <input
              id={`${formId}-dob`}
              type="date"
              value={textFields.dateOfBirth}
              max={todayIsoDate()}
              onChange={(e) => updateField('dateOfBirth', e.target.value)}
              aria-invalid={Boolean(fieldErrors.dateOfBirth)}
              aria-describedby={fieldErrors.dateOfBirth ? `${formId}-dob-error` : undefined}
            />
            {fieldErrors.dateOfBirth && (
              <span id={`${formId}-dob-error`} className="form-field__error">
                {fieldErrors.dateOfBirth}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor={`${formId}-colour`}>Colour</label>
            <input
              id={`${formId}-colour`}
              type="text"
              value={textFields.colour}
              onChange={(e) => updateField('colour', e.target.value)}
              maxLength={MAX_TEXT_LENGTH}
              placeholder="e.g. Brown, Black and white"
              aria-invalid={Boolean(fieldErrors.colour)}
              aria-describedby={fieldErrors.colour ? `${formId}-colour-error` : undefined}
            />
            {fieldErrors.colour && (
              <span id={`${formId}-colour-error`} className="form-field__error">
                {fieldErrors.colour}
              </span>
            )}
          </div>
        </div>
      </fieldset>

      <fieldset className="pet-form__section">
        <legend>Weight (optional)</legend>
        <p className="pet-form__notice">
          This sets the pet's current weight on their profile. To keep a full weight history,
          use the Weight History page after saving.
        </p>

        <div className="pet-form__grid">
          <div className="form-field">
            <label htmlFor={`${formId}-weight-value`}>Weight value</label>
            <input
              id={`${formId}-weight-value`}
              type="number"
              min="0.01"
              step="0.01"
              inputMode="decimal"
              value={textFields.weightValue}
              onChange={(e) => updateField('weightValue', e.target.value)}
              aria-invalid={Boolean(fieldErrors.weightValue)}
              aria-describedby={
                fieldErrors.weightValue ? `${formId}-weight-value-error` : undefined
              }
            />
            {fieldErrors.weightValue && (
              <span id={`${formId}-weight-value-error`} className="form-field__error">
                {fieldErrors.weightValue}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor={`${formId}-weight-unit`}>Weight unit</label>
            <select
              id={`${formId}-weight-unit`}
              value={textFields.weightUnit}
              onChange={(e) => updateField('weightUnit', e.target.value)}
            >
              {WEIGHT_UNIT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </fieldset>

      <fieldset className="pet-form__section">
        <legend>Identification (optional)</legend>

        <div className="form-field">
          <label htmlFor={`${formId}-microchip`}>Microchip number</label>
          <input
            id={`${formId}-microchip`}
            type="text"
            value={textFields.microchipNumber}
            onChange={(e) => updateField('microchipNumber', e.target.value)}
            maxLength={MAX_TEXT_LENGTH}
          />
        </div>
      </fieldset>

      <fieldset className="pet-form__section">
        <legend>Owner-Reported Health Information (optional)</legend>

        <TagListField
          id={`${formId}-allergies`}
          label="Owner-reported allergies"
          note="This information is reported by the pet owner and has not necessarily been verified by a veterinarian."
          values={allergies}
          onChange={setAllergies}
          placeholder="e.g. Chicken"
        />

        <TagListField
          id={`${formId}-conditions`}
          label="Owner-reported health conditions"
          note="This information is owner-reported and does not represent a veterinary diagnosis."
          values={conditions}
          onChange={setConditions}
          placeholder="e.g. Joint stiffness"
        />
      </fieldset>

      <div className="pet-form__actions">
        <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            className="btn btn--secondary"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
