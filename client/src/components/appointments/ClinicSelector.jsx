import { useEffect, useId, useState } from 'react';
import { ErrorMessage } from '../common/ErrorMessage';

export function ClinicSelector({ clinic, isLoading, error, onLookup }) {
  const formId = useId();
  const [clinicIdInput, setClinicIdInput] = useState(clinic?.clinicId || '');

  useEffect(() => {
    setClinicIdInput(clinic?.clinicId || '');
  }, [clinic?.clinicId]);

  const handleLookupClick = () => {
    const trimmed = clinicIdInput.trim();
    if (!trimmed) return;
    onLookup(trimmed);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleLookupClick();
    }
  };

  return (
    <fieldset className="appointment-booking-step">
      <legend>Select Clinic</legend>

      <p className="pet-form__notice">
        Enter the clinic ID provided by your veterinary clinic to find its available services and
        appointment times.
      </p>

      <div className="clinic-selector">
        <div className="form-field">
          <label htmlFor={`${formId}-clinic-id`}>Clinic ID</label>
          <input
            id={`${formId}-clinic-id`}
            type="text"
            value={clinicIdInput}
            placeholder="e.g. CLI-000123"
            onChange={(e) => setClinicIdInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>
        <button type="button" className="btn btn--secondary" onClick={handleLookupClick} disabled={isLoading}>
          {isLoading ? 'Looking up...' : 'Find Clinic'}
        </button>
      </div>

      {error && (
        <ErrorMessage message={error.message} details={error.details} requestId={error.requestId} />
      )}

      {clinic && (
        <div className="clinic-card" aria-live="polite">
          <div className="clinic-card__header">
            <span className="clinic-card__name">{clinic.name}</span>
            <span className="clinic-card__id">{clinic.clinicId}</span>
          </div>
          <dl className="clinic-card__meta">
            {clinic.address?.city && (
              <div>
                <dt>Location</dt>
                <dd>
                  {[clinic.address.city, clinic.address.district].filter(Boolean).join(', ') ||
                    'Not provided'}
                </dd>
              </div>
            )}
            {clinic.phone && (
              <div>
                <dt>Phone</dt>
                <dd>{clinic.phone}</dd>
              </div>
            )}
            <div>
              <dt>Status</dt>
              <dd>{clinic.operationalStatus || 'Not provided'}</dd>
            </div>
          </dl>
        </div>
      )}
    </fieldset>
  );
}
