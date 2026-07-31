import { useId, useState } from 'react';
import { ErrorMessage } from '../common/ErrorMessage';

const MAX_NOTES_LENGTH = 500;

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export function AddWeightForm({ onSubmit, isSubmitting, error }) {
  const formId = useId();
  const [weightKg, setWeightKg] = useState('');
  const [recordedAt, setRecordedAt] = useState('');
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const validate = () => {
    const errors = {};
    const numericWeight = Number(weightKg);

    if (!weightKg || Number.isNaN(numericWeight) || numericWeight <= 0) {
      errors.weightKg = 'Weight must be a number greater than zero';
    }

    if (recordedAt) {
      const parsed = new Date(recordedAt);
      if (Number.isNaN(parsed.getTime())) {
        errors.recordedAt = 'Enter a valid date';
      } else if (parsed > new Date()) {
        errors.recordedAt = 'Recorded date cannot be in the future';
      }
    }

    if (notes.trim().length > MAX_NOTES_LENGTH) {
      errors.notes = `Must be ${MAX_NOTES_LENGTH} characters or fewer`;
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

    onSubmit({ weightKg, recordedAt, notes });
    setWeightKg('');
    setRecordedAt('');
    setNotes('');
  };

  return (
    <form className="add-weight-form" onSubmit={handleSubmit} noValidate>
      {error && (
        <ErrorMessage message={error.message} details={error.details} requestId={error.requestId} />
      )}

      <div className="add-weight-form__grid">
        <div className="form-field">
          <label htmlFor={`${formId}-weight-kg`}>Weight (kg)</label>
          <input
            id={`${formId}-weight-kg`}
            type="number"
            min="0.01"
            step="0.01"
            inputMode="decimal"
            value={weightKg}
            onChange={(e) => {
              setWeightKg(e.target.value);
              setFieldErrors((prev) => ({ ...prev, weightKg: undefined }));
            }}
            aria-invalid={Boolean(fieldErrors.weightKg)}
            aria-describedby={fieldErrors.weightKg ? `${formId}-weight-kg-error` : undefined}
            required
          />
          {fieldErrors.weightKg && (
            <span id={`${formId}-weight-kg-error`} className="form-field__error">
              {fieldErrors.weightKg}
            </span>
          )}
        </div>

        <div className="form-field">
          <label htmlFor={`${formId}-recorded-at`}>Recorded date (optional)</label>
          <input
            id={`${formId}-recorded-at`}
            type="date"
            max={todayIsoDate()}
            value={recordedAt}
            onChange={(e) => {
              setRecordedAt(e.target.value);
              setFieldErrors((prev) => ({ ...prev, recordedAt: undefined }));
            }}
            aria-invalid={Boolean(fieldErrors.recordedAt)}
            aria-describedby={fieldErrors.recordedAt ? `${formId}-recorded-at-error` : undefined}
          />
          {fieldErrors.recordedAt && (
            <span id={`${formId}-recorded-at-error`} className="form-field__error">
              {fieldErrors.recordedAt}
            </span>
          )}
        </div>
      </div>

      <div className="form-field">
        <label htmlFor={`${formId}-notes`}>Notes (optional)</label>
        <textarea
          id={`${formId}-notes`}
          rows={3}
          value={notes}
          maxLength={MAX_NOTES_LENGTH}
          onChange={(e) => {
            setNotes(e.target.value);
            setFieldErrors((prev) => ({ ...prev, notes: undefined }));
          }}
          aria-invalid={Boolean(fieldErrors.notes)}
          aria-describedby={`${formId}-notes-help${fieldErrors.notes ? ` ${formId}-notes-error` : ''}`}
        />
        <p id={`${formId}-notes-help`} className="add-weight-form__help">
          Add a short note about the measurement, such as the device or time of day.
        </p>
        {fieldErrors.notes && (
          <span id={`${formId}-notes-error`} className="form-field__error">
            {fieldErrors.notes}
          </span>
        )}
      </div>

      <div className="add-weight-form__actions">
        <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : 'Add Weight Record'}
        </button>
      </div>
    </form>
  );
}
