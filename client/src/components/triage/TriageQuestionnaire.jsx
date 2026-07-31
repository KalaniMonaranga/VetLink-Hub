import { useId, useState } from 'react';
import { TriageProgress } from './TriageProgress';
import {
  SPECIES_OPTIONS,
  SYMPTOM_CODE_OPTIONS,
  CONSCIOUSNESS_STATUS_OPTIONS,
  BREATHING_STATUS_OPTIONS,
  BLEEDING_STATUS_OPTIONS,
  MOBILITY_STATUS_OPTIONS,
  PAIN_BEHAVIOUR_OPTIONS,
  TRISTATE_OPTIONS,
  SYMPTOM_FREQUENCY_OPTIONS,
} from '../../config/triageConstants';

const MAX_DESCRIPTION_LENGTH = 500;

const STEP_LABELS = ['Pet basics', 'Symptoms', 'Critical signs', 'Additional context', 'Review'];
const TOTAL_STEPS = STEP_LABELS.length;

function RadioGroup({ legend, name, options, value, onChange, required }) {
  const groupId = useId();
  return (
    <fieldset className="triage-questionnaire__fieldset">
      <legend>
        {legend}
        {required && <span aria-hidden="true"> *</span>}
      </legend>
      <div className="triage-questionnaire__option-list" role="radiogroup" aria-label={legend}>
        {options.map((option) => (
          <label
            key={option.value}
            className={`service-card${value === option.value ? ' service-card--selected' : ''}`}
          >
            <input
              type="radio"
              name={`${groupId}-${name}`}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function TriageQuestionnaire({ answers, onAnswersChange, onSubmit, isSubmitting }) {
  const [step, setStep] = useState(1);
  const [stepError, setStepError] = useState(null);
  const formId = useId();

  const update = (field, value) => onAnswersChange({ ...answers, [field]: value });

  const toggleSymptomCode = (code) => {
    const current = answers.symptomCodes || [];
    if (current.includes(code)) {
      update('symptomCodes', current.filter((c) => c !== code));
    } else {
      update('symptomCodes', [...current, code]);
    }
  };

  const validateStep = () => {
    if (step === 1 && !answers.species) {
      return 'Please select your pet\'s species to continue.';
    }
    if (step === 3) {
      if (!answers.consciousnessStatus || !answers.breathingStatus || !answers.bleedingStatus) {
        return 'Please answer all critical questions (choose "Unknown" if you are not sure).';
      }
    }
    return null;
  };

  const goNext = () => {
    const error = validateStep();
    if (error) {
      setStepError(error);
      return;
    }
    setStepError(null);
    setStep((prev) => Math.min(prev + 1, TOTAL_STEPS));
  };

  const goBack = () => {
    setStepError(null);
    setStep((prev) => Math.max(prev - 1, 1));
  };

  const handleFinalSubmit = (event) => {
    event.preventDefault();
    const error = validateStep();
    if (error) {
      setStepError(error);
      return;
    }
    onSubmit();
  };

  return (
    <form className="triage-questionnaire" onSubmit={handleFinalSubmit} noValidate>
      <TriageProgress currentStep={step} totalSteps={TOTAL_STEPS} stepLabel={STEP_LABELS[step - 1]} />

      {stepError && (
        <p className="form-field__error" role="alert" aria-live="assertive">
          {stepError}
        </p>
      )}

      {step === 1 && (
        <>
          <RadioGroup
            legend="What species is your pet?"
            name="species"
            options={SPECIES_OPTIONS}
            value={answers.species}
            onChange={(value) => update('species', value)}
            required
          />
          <div className="triage-questionnaire__grid">
            <div className="form-field">
              <label htmlFor={`${formId}-age`}>Age (months, optional)</label>
              <input
                id={`${formId}-age`}
                type="number"
                min="0"
                value={answers.ageMonths ?? ''}
                onChange={(e) => update('ageMonths', e.target.value === '' ? undefined : Number(e.target.value))}
              />
            </div>
            <div className="form-field">
              <label htmlFor={`${formId}-weight`}>Weight (kg, optional)</label>
              <input
                id={`${formId}-weight`}
                type="number"
                min="0"
                step="0.1"
                value={answers.weightKg ?? ''}
                onChange={(e) => update('weightKg', e.target.value === '' ? undefined : Number(e.target.value))}
              />
            </div>
          </div>
          <RadioGroup
            legend="Is your pet currently pregnant?"
            name="pregnancyStatus"
            options={TRISTATE_OPTIONS}
            value={answers.pregnancyStatus}
            onChange={(value) => update('pregnancyStatus', value)}
          />
        </>
      )}

      {step === 2 && (
        <>
          <fieldset className="triage-questionnaire__fieldset">
            <legend>What symptoms are you seeing?</legend>
            <div className="emergency-symptom-list">
              {SYMPTOM_CODE_OPTIONS.map((option) => (
                <label key={option.value} className="emergency-symptom-item">
                  <input
                    type="checkbox"
                    checked={(answers.symptomCodes || []).includes(option.value)}
                    onChange={() => toggleSymptomCode(option.value)}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <RadioGroup
            legend="How often are the symptoms occurring?"
            name="symptomFrequency"
            options={SYMPTOM_FREQUENCY_OPTIONS}
            value={answers.symptomFrequency}
            onChange={(value) => update('symptomFrequency', value)}
          />
          <RadioGroup
            legend="Has your pet had repeated vomiting or diarrhoea?"
            name="repeatedVomitingOrDiarrhoea"
            options={TRISTATE_OPTIONS}
            value={answers.repeatedVomitingOrDiarrhoea}
            onChange={(value) => update('repeatedVomitingOrDiarrhoea', value)}
          />
        </>
      )}

      {step === 3 && (
        <>
          <p className="pet-form__notice">
            These questions help identify signs that need urgent attention. Choose "Unknown" if
            you are not sure — do not guess.
          </p>
          <RadioGroup
            legend="Consciousness / alertness"
            name="consciousnessStatus"
            options={CONSCIOUSNESS_STATUS_OPTIONS}
            value={answers.consciousnessStatus}
            onChange={(value) => update('consciousnessStatus', value)}
            required
          />
          <RadioGroup
            legend="Breathing"
            name="breathingStatus"
            options={BREATHING_STATUS_OPTIONS}
            value={answers.breathingStatus}
            onChange={(value) => update('breathingStatus', value)}
            required
          />
          <RadioGroup
            legend="Bleeding"
            name="bleedingStatus"
            options={BLEEDING_STATUS_OPTIONS}
            value={answers.bleedingStatus}
            onChange={(value) => update('bleedingStatus', value)}
            required
          />
          <RadioGroup
            legend="Recent trauma (e.g. hit by a vehicle, fall)?"
            name="trauma"
            options={TRISTATE_OPTIONS}
            value={answers.trauma}
            onChange={(value) => update('trauma', value)}
          />
          <RadioGroup
            legend="Possible ingestion of a toxic or unknown substance?"
            name="possibleIngestion"
            options={TRISTATE_OPTIONS}
            value={answers.possibleIngestion}
            onChange={(value) => update('possibleIngestion', value)}
          />
          <RadioGroup
            legend="Seizure?"
            name="seizure"
            options={TRISTATE_OPTIONS}
            value={answers.seizure}
            onChange={(value) => update('seizure', value)}
          />
        </>
      )}

      {step === 4 && (
        <>
          <RadioGroup
            legend="Ability to stand or walk"
            name="mobilityStatus"
            options={MOBILITY_STATUS_OPTIONS}
            value={answers.mobilityStatus}
            onChange={(value) => update('mobilityStatus', value)}
          />
          <RadioGroup
            legend="Pain behaviour"
            name="painBehaviour"
            options={PAIN_BEHAVIOUR_OPTIONS}
            value={answers.painBehaviour}
            onChange={(value) => update('painBehaviour', value)}
          />
          <div className="form-field">
            <label htmlFor={`${formId}-description`}>
              Anything else you want to add? (optional, supplementary context only)
            </label>
            <textarea
              id={`${formId}-description`}
              rows={4}
              maxLength={MAX_DESCRIPTION_LENGTH}
              value={answers.additionalDescription || ''}
              onChange={(e) => update('additionalDescription', e.target.value)}
            />
          </div>
        </>
      )}

      {step === 5 && (
        <fieldset className="triage-questionnaire__fieldset">
          <legend>Review your answers</legend>
          <p className="pet-form__notice">
            Please confirm the information above is accurate before submitting. This assessment
            does not diagnose your pet and does not replace veterinary advice.
          </p>
          <dl className="pet-identity-grid">
            <div>
              <dt>Species</dt>
              <dd>{answers.species || 'Not provided'}</dd>
            </div>
            <div>
              <dt>Symptoms</dt>
              <dd>{(answers.symptomCodes || []).join(', ') || 'None selected'}</dd>
            </div>
            <div>
              <dt>Consciousness</dt>
              <dd>{answers.consciousnessStatus}</dd>
            </div>
            <div>
              <dt>Breathing</dt>
              <dd>{answers.breathingStatus}</dd>
            </div>
            <div>
              <dt>Bleeding</dt>
              <dd>{answers.bleedingStatus}</dd>
            </div>
          </dl>
        </fieldset>
      )}

      <div className="appointment-booking-form__actions triage-questionnaire__nav">
        {step > 1 && (
          <button type="button" className="btn btn--secondary" onClick={goBack} disabled={isSubmitting}>
            Back
          </button>
        )}
        {step < TOTAL_STEPS && (
          <button type="button" className="btn btn--primary" onClick={goNext}>
            Next
          </button>
        )}
        {step === TOTAL_STEPS && (
          <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
            {isSubmitting ? 'Submitting...' : 'Get my assessment'}
          </button>
        )}
      </div>
    </form>
  );
}
