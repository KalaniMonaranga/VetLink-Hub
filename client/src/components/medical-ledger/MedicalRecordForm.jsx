import { useState } from 'react';
import { RECORD_TYPE_OPTIONS, DIAGNOSIS_STATUS_OPTIONS } from '../../config/medicalRecordConstants';

function toDateTimeLocalValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

function toDateValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

function StringListField({ label, name, values, onChange, help }) {
  const [draft, setDraft] = useState('');

  const addValue = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    const exists = values.some((v) => v.toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      setDraft('');
      return;
    }
    onChange([...values, trimmed]);
    setDraft('');
  };

  const removeValue = (index) => {
    onChange(values.filter((_, i) => i !== index));
  };

  return (
    <div className="form-field">
      <label htmlFor={`${name}-input`}>{label}</label>
      <div className="medical-record-form__array-field">
        <input
          id={`${name}-input`}
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              addValue();
            }
          }}
        />
        <button type="button" className="btn btn--secondary" onClick={addValue}>
          Add
        </button>
      </div>
      {help && <p className="medical-record-form__help">{help}</p>}
      {values.length > 0 && (
        <ul className="medical-record-form__tag-list">
          {values.map((value, index) => (
            <li key={`${name}-${value}-${index}`}>
              <span>{value}</span>
              <button
                type="button"
                className="medical-record-form__tag-remove"
                onClick={() => removeValue(index)}
                aria-label={`Remove ${value}`}
              >
                &times;
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function DiagnosesField({ diagnoses, onChange }) {
  const updateItem = (index, field, value) => {
    const next = diagnoses.map((item, i) => (i === index ? { ...item, [field]: value } : item));
    onChange(next);
  };

  const addItem = () => {
    onChange([...diagnoses, { name: '', status: 'provisional', notes: '' }]);
  };

  const removeItem = (index) => {
    onChange(diagnoses.filter((_, i) => i !== index));
  };

  return (
    <fieldset>
      <legend>Diagnoses</legend>
      {diagnoses.map((diagnosis, index) => (
        <div className="medical-record-form__diagnosis-row" key={`diagnosis-${index}`}>
          <div className="form-field">
            <label htmlFor={`diagnosis-name-${index}`}>Diagnosis name</label>
            <input
              id={`diagnosis-name-${index}`}
              type="text"
              value={diagnosis.name}
              onChange={(event) => updateItem(index, 'name', event.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor={`diagnosis-status-${index}`}>Status</label>
            <select
              id={`diagnosis-status-${index}`}
              value={diagnosis.status}
              onChange={(event) => updateItem(index, 'status', event.target.value)}
            >
              {DIAGNOSIS_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor={`diagnosis-notes-${index}`}>Notes</label>
            <input
              id={`diagnosis-notes-${index}`}
              type="text"
              value={diagnosis.notes || ''}
              onChange={(event) => updateItem(index, 'notes', event.target.value)}
            />
          </div>
          <button type="button" className="btn btn--secondary" onClick={() => removeItem(index)}>
            Remove diagnosis
          </button>
        </div>
      ))}
      <button type="button" className="btn btn--secondary" onClick={addItem}>
        Add diagnosis
      </button>
    </fieldset>
  );
}

function TreatmentsField({ treatments, onChange }) {
  const updateItem = (index, field, value) => {
    const next = treatments.map((item, i) => (i === index ? { ...item, [field]: value } : item));
    onChange(next);
  };

  const addItem = () => {
    onChange([...treatments, { name: '', details: '' }]);
  };

  const removeItem = (index) => {
    onChange(treatments.filter((_, i) => i !== index));
  };

  return (
    <fieldset>
      <legend>Treatments</legend>
      {treatments.map((treatment, index) => (
        <div className="medical-record-form__diagnosis-row" key={`treatment-${index}`}>
          <div className="form-field">
            <label htmlFor={`treatment-name-${index}`}>Treatment name</label>
            <input
              id={`treatment-name-${index}`}
              type="text"
              value={treatment.name}
              onChange={(event) => updateItem(index, 'name', event.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor={`treatment-details-${index}`}>Details</label>
            <input
              id={`treatment-details-${index}`}
              type="text"
              value={treatment.details || ''}
              onChange={(event) => updateItem(index, 'details', event.target.value)}
            />
          </div>
          <button type="button" className="btn btn--secondary" onClick={() => removeItem(index)}>
            Remove treatment
          </button>
        </div>
      ))}
      <button type="button" className="btn btn--secondary" onClick={addItem}>
        Add treatment
      </button>
    </fieldset>
  );
}

export function MedicalRecordForm({ initialValues, onSubmit, isSubmitting, error, submitLabel, onCancel }) {
  const [recordType, setRecordType] = useState(initialValues?.recordType || 'consultation');
  const [visitDate, setVisitDate] = useState(toDateTimeLocalValue(initialValues?.visitDate));
  const [chiefComplaint, setChiefComplaint] = useState(initialValues?.chiefComplaint || '');
  const [symptoms, setSymptoms] = useState(initialValues?.symptoms || []);
  const [examinationFindings, setExaminationFindings] = useState(initialValues?.examinationFindings || []);
  const [diagnoses, setDiagnoses] = useState(initialValues?.diagnoses || []);
  const [treatments, setTreatments] = useState(initialValues?.treatments || []);
  const [allergiesObserved, setAllergiesObserved] = useState(initialValues?.allergiesObserved || []);
  const [clinicalNotes, setClinicalNotes] = useState(initialValues?.clinicalNotes || '');
  const [followUpInstructions, setFollowUpInstructions] = useState(initialValues?.followUpInstructions || '');
  const [nextReviewDate, setNextReviewDate] = useState(toDateValue(initialValues?.nextReviewDate));
  const [vitals, setVitals] = useState({
    temperatureC: initialValues?.vitals?.temperatureC ?? '',
    heartRateBpm: initialValues?.vitals?.heartRateBpm ?? '',
    respiratoryRateBpm: initialValues?.vitals?.respiratoryRateBpm ?? '',
    weightKg: initialValues?.vitals?.weightKg ?? '',
  });
  const [validationError, setValidationError] = useState(null);

  const updateVital = (field, value) => {
    setVitals((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!recordType) {
      setValidationError('Record type is required.');
      return;
    }
    if (!visitDate) {
      setValidationError('Visit date is required.');
      return;
    }

    setValidationError(null);

    const payload = {
      recordType,
      visitDate: new Date(visitDate).toISOString(),
      chiefComplaint: chiefComplaint.trim(),
      symptoms,
      examinationFindings,
      diagnoses: diagnoses.filter((d) => d.name.trim()),
      treatments: treatments.filter((t) => t.name.trim()),
      allergiesObserved,
      clinicalNotes: clinicalNotes.trim(),
      followUpInstructions: followUpInstructions.trim(),
    };

    if (nextReviewDate) {
      payload.nextReviewDate = new Date(nextReviewDate).toISOString();
    }

    const vitalsPayload = {};
    Object.entries(vitals).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        vitalsPayload[key] = Number(value);
      }
    });
    if (Object.keys(vitalsPayload).length > 0) {
      payload.vitals = vitalsPayload;
    }

    onSubmit(payload);
  };

  return (
    <form className="medical-record-form" onSubmit={handleSubmit} noValidate>
      <div className="medical-record-form__section">
        <div className="medical-record-form__grid">
          <div className="form-field">
            <label htmlFor="recordType">Record type</label>
            <select
              id="recordType"
              value={recordType}
              onChange={(event) => setRecordType(event.target.value)}
              required
            >
              {RECORD_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="visitDate">Visit date and time</label>
            <input
              id="visitDate"
              type="datetime-local"
              value={visitDate}
              onChange={(event) => setVisitDate(event.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="chiefComplaint">Chief complaint</label>
          <input
            id="chiefComplaint"
            type="text"
            value={chiefComplaint}
            onChange={(event) => setChiefComplaint(event.target.value)}
          />
        </div>
      </div>

      <div className="medical-record-form__section">
        <StringListField
          label="Symptoms"
          name="symptoms"
          values={symptoms}
          onChange={setSymptoms}
        />
        <StringListField
          label="Examination findings"
          name="examinationFindings"
          values={examinationFindings}
          onChange={setExaminationFindings}
        />
        <StringListField
          label="Allergies observed"
          name="allergiesObserved"
          values={allergiesObserved}
          onChange={setAllergiesObserved}
        />
      </div>

      <fieldset className="medical-record-form__section">
        <legend>Vital signs</legend>
        <div className="medical-record-form__grid">
          <div className="form-field">
            <label htmlFor="temperatureC">Temperature (&deg;C)</label>
            <input
              id="temperatureC"
              type="number"
              min="0"
              step="0.1"
              value={vitals.temperatureC}
              onChange={(event) => updateVital('temperatureC', event.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="heartRateBpm">Heart rate (bpm)</label>
            <input
              id="heartRateBpm"
              type="number"
              min="0"
              value={vitals.heartRateBpm}
              onChange={(event) => updateVital('heartRateBpm', event.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="respiratoryRateBpm">Respiratory rate (breaths/min)</label>
            <input
              id="respiratoryRateBpm"
              type="number"
              min="0"
              value={vitals.respiratoryRateBpm}
              onChange={(event) => updateVital('respiratoryRateBpm', event.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="weightKg">Weight (kg)</label>
            <input
              id="weightKg"
              type="number"
              min="0"
              step="0.01"
              value={vitals.weightKg}
              onChange={(event) => updateVital('weightKg', event.target.value)}
            />
          </div>
        </div>
      </fieldset>

      <div className="medical-record-form__section">
        <DiagnosesField diagnoses={diagnoses} onChange={setDiagnoses} />
        <p className="medical-record-form__help">Enter the veterinarian&apos;s clinical assessment.</p>
      </div>

      <div className="medical-record-form__section">
        <TreatmentsField treatments={treatments} onChange={setTreatments} />
      </div>

      <div className="medical-record-form__section">
        <div className="form-field">
          <label htmlFor="clinicalNotes">Clinical notes</label>
          <textarea
            id="clinicalNotes"
            value={clinicalNotes}
            onChange={(event) => setClinicalNotes(event.target.value)}
          />
        </div>

        <div className="form-field">
          <label htmlFor="followUpInstructions">Follow-up instructions</label>
          <textarea
            id="followUpInstructions"
            value={followUpInstructions}
            onChange={(event) => setFollowUpInstructions(event.target.value)}
          />
        </div>

        <div className="form-field">
          <label htmlFor="nextReviewDate">Next review date</label>
          <input
            id="nextReviewDate"
            type="date"
            value={nextReviewDate}
            onChange={(event) => setNextReviewDate(event.target.value)}
          />
        </div>
      </div>

      {(validationError || error) && (
        <p className="form-field__error" role="alert">
          {validationError || error.message}
        </p>
      )}

      <div className="medical-record-form__actions">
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
