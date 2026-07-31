import { useState } from 'react';

function toDateValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export function VaccinationForm({ initialValues, onSubmit, isSubmitting, error, submitLabel, onCancel }) {
  const [vaccineName, setVaccineName] = useState(initialValues?.vaccineName || '');
  const [vaccineCode, setVaccineCode] = useState(initialValues?.vaccineCode || '');
  const [administeredDate, setAdministeredDate] = useState(toDateValue(initialValues?.administeredDate));
  const [nextDueDate, setNextDueDate] = useState(toDateValue(initialValues?.nextDueDate));
  const [doseNumber, setDoseNumber] = useState(
    initialValues?.doseNumber !== undefined && initialValues?.doseNumber !== null
      ? String(initialValues.doseNumber)
      : ''
  );
  const [manufacturer, setManufacturer] = useState(initialValues?.manufacturer || '');
  const [batchNumber, setBatchNumber] = useState(initialValues?.batchNumber || '');
  const [administrationRoute, setAdministrationRoute] = useState(initialValues?.administrationRoute || '');
  const [clinicName, setClinicName] = useState(initialValues?.clinicName || '');
  const [notes, setNotes] = useState(initialValues?.notes || '');
  const [validationError, setValidationError] = useState(null);

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!vaccineName.trim()) {
      setValidationError('Vaccine name is required.');
      return;
    }
    if (!administeredDate) {
      setValidationError('Administered date is required.');
      return;
    }
    if (nextDueDate && new Date(nextDueDate) <= new Date(administeredDate)) {
      setValidationError('Next due date must be after the administered date.');
      return;
    }
    if (doseNumber !== '') {
      const parsedDose = Number(doseNumber);
      if (!Number.isFinite(parsedDose) || parsedDose < 1) {
        setValidationError('Dose number must be a number of at least 1.');
        return;
      }
    }

    setValidationError(null);

    const payload = {
      vaccineName: vaccineName.trim(),
      administeredDate: new Date(administeredDate).toISOString(),
    };

    if (vaccineCode.trim()) payload.vaccineCode = vaccineCode.trim();
    if (nextDueDate) payload.nextDueDate = new Date(nextDueDate).toISOString();
    if (doseNumber !== '') payload.doseNumber = Number(doseNumber);
    if (manufacturer.trim()) payload.manufacturer = manufacturer.trim();
    if (batchNumber.trim()) payload.batchNumber = batchNumber.trim();
    if (administrationRoute.trim()) payload.administrationRoute = administrationRoute.trim();
    if (clinicName.trim()) payload.clinicName = clinicName.trim();
    if (notes.trim()) payload.notes = notes.trim();

    onSubmit(payload);
  };

  return (
    <form className="vaccination-form" onSubmit={handleSubmit} noValidate>
      <div className="vaccination-form__section">
        <div className="vaccination-form__grid">
          <div className="form-field">
            <label htmlFor="vaccineName">Vaccine name</label>
            <input
              id="vaccineName"
              type="text"
              value={vaccineName}
              onChange={(event) => setVaccineName(event.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="vaccineCode">Vaccine code</label>
            <input
              id="vaccineCode"
              type="text"
              value={vaccineCode}
              onChange={(event) => setVaccineCode(event.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="administeredDate">Administered date</label>
            <input
              id="administeredDate"
              type="date"
              value={administeredDate}
              onChange={(event) => setAdministeredDate(event.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="nextDueDate">Next due date</label>
            <input
              id="nextDueDate"
              type="date"
              value={nextDueDate}
              onChange={(event) => setNextDueDate(event.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="doseNumber">Dose number</label>
            <input
              id="doseNumber"
              type="number"
              min="1"
              step="1"
              value={doseNumber}
              onChange={(event) => setDoseNumber(event.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="administrationRoute">Administration route</label>
            <input
              id="administrationRoute"
              type="text"
              value={administrationRoute}
              onChange={(event) => setAdministrationRoute(event.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="manufacturer">Manufacturer</label>
            <input
              id="manufacturer"
              type="text"
              value={manufacturer}
              onChange={(event) => setManufacturer(event.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="batchNumber">Batch number</label>
            <input
              id="batchNumber"
              type="text"
              value={batchNumber}
              onChange={(event) => setBatchNumber(event.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="clinicName">Clinic name</label>
            <input
              id="clinicName"
              type="text"
              value={clinicName}
              onChange={(event) => setClinicName(event.target.value)}
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="notes">Notes</label>
          <textarea id="notes" value={notes} onChange={(event) => setNotes(event.target.value)} />
        </div>
      </div>

      {(validationError || error) && (
        <p className="form-field__error" role="alert">
          {validationError || error.message}
        </p>
      )}

      <div className="vaccination-form__actions">
        <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : submitLabel || 'Save'}
        </button>
        {onCancel && (
          <button type="button" className="btn btn--secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
