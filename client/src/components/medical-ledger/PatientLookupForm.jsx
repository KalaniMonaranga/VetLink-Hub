import { useState } from 'react';

export function PatientLookupForm({ onLookup, isSubmitting, error }) {
  const [petId, setPetId] = useState('');
  const [validationError, setValidationError] = useState(null);

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = petId.trim();

    if (!trimmed) {
      setValidationError('Enter a pet ID to continue.');
      return;
    }

    setValidationError(null);
    onLookup(trimmed);
  };

  return (
    <form className="patient-lookup-form" onSubmit={handleSubmit} noValidate>
      <div className="form-field">
        <label htmlFor="pet-id-lookup">Pet ID</label>
        <input
          id="pet-id-lookup"
          name="petId"
          type="text"
          value={petId}
          onChange={(event) => setPetId(event.target.value)}
          aria-invalid={Boolean(validationError) || undefined}
          aria-describedby="pet-id-lookup-help pet-id-lookup-error"
          autoComplete="off"
        />
        <p id="pet-id-lookup-help" className="patient-lookup-form__help">
          Enter the pet business ID provided in the Pet Passport or appointment information.
        </p>
        {validationError && (
          <p id="pet-id-lookup-error" className="form-field__error" role="alert">
            {validationError}
          </p>
        )}
      </div>

      {error && (
        <p className="form-field__error" role="alert">
          {error.message}
        </p>
      )}

      <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
        {isSubmitting ? 'Looking up...' : 'Find Patient'}
      </button>
    </form>
  );
}
