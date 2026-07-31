import { useId } from 'react';
import { OWNER_URGENCY_LABELS } from '../../utils/emergencyLabels';

const MAX_DESCRIPTION_LENGTH = 1000;

const COMMON_SYMPTOMS = [
  'Difficulty breathing',
  'Severe bleeding',
  'Seizure',
  'Loss of consciousness',
  'Trauma or injury',
  'Suspected poisoning',
  'Unable to urinate',
  'Vomiting',
  'Diarrhoea',
  'Not eating or drinking',
  'Limping or unable to walk',
  'Visible pain or distress',
];

export function EmergencySymptomForm({
  urgency,
  onUrgencyChange,
  symptoms,
  onSymptomsChange,
  description,
  onDescriptionChange,
}) {
  const formId = useId();

  const toggleSymptom = (symptom) => {
    if (symptoms.includes(symptom)) {
      onSymptomsChange(symptoms.filter((s) => s !== symptom));
    } else {
      onSymptomsChange([...symptoms, symptom]);
    }
  };

  return (
    <>
      <fieldset className="appointment-booking-step">
        <legend>How urgent does this feel to you?</legend>
        <p className="pet-form__notice">
          This is your own assessment of urgency. It helps clinics understand your situation but
          is not a medical diagnosis.
        </p>

        <div className="service-select-list">
          {Object.entries(OWNER_URGENCY_LABELS).map(([value, label]) => (
            <label
              key={value}
              className={`service-card${urgency === value ? ' service-card--selected' : ''}`}
            >
              <input
                type="radio"
                name="urgency"
                value={value}
                checked={urgency === value}
                onChange={() => onUrgencyChange(value)}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="appointment-booking-step">
        <legend>What symptoms are you seeing? (optional)</legend>

        <div className="emergency-symptom-list">
          {COMMON_SYMPTOMS.map((symptom) => (
            <label key={symptom} className="emergency-symptom-item">
              <input
                type="checkbox"
                checked={symptoms.includes(symptom)}
                onChange={() => toggleSymptom(symptom)}
              />
              <span>{symptom}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="appointment-booking-step">
        <legend>Describe what's happening (optional)</legend>
        <div className="form-field">
          <label htmlFor={`${formId}-description`}>Description</label>
          <textarea
            id={`${formId}-description`}
            rows={4}
            value={description}
            maxLength={MAX_DESCRIPTION_LENGTH}
            onChange={(e) => onDescriptionChange(e.target.value)}
          />
        </div>
      </fieldset>
    </>
  );
}
