import { useState } from 'react';

function toDateValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

function emptyItem() {
  return {
    medicationName: '',
    genericName: '',
    doseText: '',
    unit: '',
    route: '',
    frequency: '',
    duration: '',
    quantity: '',
    instructions: '',
    notes: '',
  };
}

function MedicationItem({ item, index, onChange, onRemove, canRemove }) {
  const updateField = (field, value) => {
    onChange(index, { ...item, [field]: value });
  };

  return (
    <div className="medication-item" role="group" aria-label={`Medication ${index + 1}`}>
      <div className="medication-item__header">
        <h4>Medication {index + 1}</h4>
        {canRemove && (
          <button type="button" className="btn btn--secondary" onClick={() => onRemove(index)}>
            Remove medication
          </button>
        )}
      </div>

      <div className="prescription-form__grid">
        <div className="form-field">
          <label htmlFor={`medicationName-${index}`}>Medication name</label>
          <input
            id={`medicationName-${index}`}
            type="text"
            value={item.medicationName}
            onChange={(event) => updateField('medicationName', event.target.value)}
            required
          />
        </div>
        <div className="form-field">
          <label htmlFor={`genericName-${index}`}>Generic name</label>
          <input
            id={`genericName-${index}`}
            type="text"
            value={item.genericName}
            onChange={(event) => updateField('genericName', event.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor={`doseText-${index}`}>Dose</label>
          <input
            id={`doseText-${index}`}
            type="text"
            value={item.doseText}
            onChange={(event) => updateField('doseText', event.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor={`unit-${index}`}>Unit</label>
          <input
            id={`unit-${index}`}
            type="text"
            value={item.unit}
            onChange={(event) => updateField('unit', event.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor={`route-${index}`}>Route</label>
          <input
            id={`route-${index}`}
            type="text"
            value={item.route}
            onChange={(event) => updateField('route', event.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor={`frequency-${index}`}>Frequency</label>
          <input
            id={`frequency-${index}`}
            type="text"
            value={item.frequency}
            onChange={(event) => updateField('frequency', event.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor={`duration-${index}`}>Duration</label>
          <input
            id={`duration-${index}`}
            type="text"
            value={item.duration}
            onChange={(event) => updateField('duration', event.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor={`quantity-${index}`}>Quantity</label>
          <input
            id={`quantity-${index}`}
            type="text"
            value={item.quantity}
            onChange={(event) => updateField('quantity', event.target.value)}
          />
        </div>
      </div>

      <div className="form-field">
        <label htmlFor={`instructions-${index}`}>Instructions</label>
        <textarea
          id={`instructions-${index}`}
          value={item.instructions}
          onChange={(event) => updateField('instructions', event.target.value)}
        />
      </div>

      <div className="form-field">
        <label htmlFor={`notes-${index}`}>Notes</label>
        <textarea
          id={`notes-${index}`}
          value={item.notes}
          onChange={(event) => updateField('notes', event.target.value)}
        />
      </div>
    </div>
  );
}

export function PrescriptionForm({
  initialValues,
  medicalRecordOptions,
  onSubmit,
  isSubmitting,
  error,
  submitLabel,
  onCancel,
}) {
  const [relatedMedicalRecord, setRelatedMedicalRecord] = useState(initialValues?.relatedMedicalRecord || '');
  const [prescribedDate, setPrescribedDate] = useState(toDateValue(initialValues?.prescribedDate));
  const [startDate, setStartDate] = useState(toDateValue(initialValues?.startDate));
  const [endDate, setEndDate] = useState(toDateValue(initialValues?.endDate));
  const [items, setItems] = useState(
    initialValues?.items && initialValues.items.length > 0
      ? initialValues.items.map((item) => ({ ...emptyItem(), ...item }))
      : [emptyItem()]
  );
  const [clinicalReason, setClinicalReason] = useState(initialValues?.clinicalReason || '');
  const [veterinarianNotes, setVeterinarianNotes] = useState(initialValues?.veterinarianNotes || '');
  const [validationError, setValidationError] = useState(null);

  const updateItem = (index, nextItem) => {
    setItems((prev) => prev.map((item, i) => (i === index ? nextItem : item)));
  };

  const addItem = () => {
    setItems((prev) => [...prev, emptyItem()]);
  };

  const removeItem = (index) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const trimmedItems = items.map((item) => ({
      medicationName: item.medicationName.trim(),
      genericName: item.genericName.trim(),
      doseText: item.doseText.trim(),
      unit: item.unit.trim(),
      route: item.route.trim(),
      frequency: item.frequency.trim(),
      duration: item.duration.trim(),
      quantity: item.quantity.trim(),
      instructions: item.instructions.trim(),
      notes: item.notes.trim(),
    }));

    const nonBlankItems = trimmedItems.filter((item) => item.medicationName);

    if (nonBlankItems.length === 0) {
      setValidationError('At least one medication with a medication name is required.');
      return;
    }

    const names = nonBlankItems.map((item) => item.medicationName.toLowerCase());
    const hasDuplicate = names.some((name, index) => names.indexOf(name) !== index);
    if (hasDuplicate) {
      setValidationError('Medication names must be unique within this prescription.');
      return;
    }

    if (startDate && endDate && new Date(endDate) <= new Date(startDate)) {
      setValidationError('End date must be after start date.');
      return;
    }

    setValidationError(null);

    const payload = {
      items: nonBlankItems.map((item) => {
        const cleaned = { medicationName: item.medicationName };
        Object.entries(item).forEach(([key, value]) => {
          if (key !== 'medicationName' && value) {
            cleaned[key] = value;
          }
        });
        return cleaned;
      }),
      clinicalReason: clinicalReason.trim(),
      veterinarianNotes: veterinarianNotes.trim(),
    };

    if (relatedMedicalRecord) {
      payload.relatedMedicalRecord = relatedMedicalRecord;
    }
    if (prescribedDate) {
      payload.prescribedDate = new Date(prescribedDate).toISOString();
    }
    if (startDate) {
      payload.startDate = new Date(startDate).toISOString();
    }
    if (endDate) {
      payload.endDate = new Date(endDate).toISOString();
    }

    onSubmit(payload);
  };

  return (
    <form className="prescription-form" onSubmit={handleSubmit} noValidate>
      <div className="prescription-form__section">
        <div className="prescription-form__grid">
          {medicalRecordOptions && medicalRecordOptions.length > 0 && (
            <div className="form-field">
              <label htmlFor="relatedMedicalRecord">Related medical record</label>
              <select
                id="relatedMedicalRecord"
                value={relatedMedicalRecord}
                onChange={(event) => setRelatedMedicalRecord(event.target.value)}
              >
                <option value="">None</option>
                {medicalRecordOptions.map((record) => (
                  <option key={record.recordId} value={record.mongoId}>
                    {record.recordId}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="form-field">
            <label htmlFor="prescribedDate">Prescribed date</label>
            <input
              id="prescribedDate"
              type="date"
              value={prescribedDate}
              onChange={(event) => setPrescribedDate(event.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="startDate">Start date</label>
            <input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="endDate">End date</label>
            <input id="endDate" type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="clinicalReason">Clinical reason</label>
          <input
            id="clinicalReason"
            type="text"
            value={clinicalReason}
            onChange={(event) => setClinicalReason(event.target.value)}
          />
        </div>
      </div>

      <fieldset className="prescription-form__section">
        <legend>Medications</legend>
        <div className="medication-list">
          {items.map((item, index) => (
            <MedicationItem
              key={index}
              item={item}
              index={index}
              onChange={updateItem}
              onRemove={removeItem}
              canRemove={items.length > 1}
            />
          ))}
        </div>
        <button type="button" className="btn btn--secondary" onClick={addItem}>
          Add Medication
        </button>
      </fieldset>

      <div className="prescription-form__section">
        <div className="form-field">
          <label htmlFor="veterinarianNotes">Veterinarian notes</label>
          <textarea
            id="veterinarianNotes"
            value={veterinarianNotes}
            onChange={(event) => setVeterinarianNotes(event.target.value)}
          />
        </div>
      </div>

      {(validationError || error) && (
        <p className="form-field__error" role="alert">
          {validationError || error.message}
        </p>
      )}

      <div className="prescription-form__actions">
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
