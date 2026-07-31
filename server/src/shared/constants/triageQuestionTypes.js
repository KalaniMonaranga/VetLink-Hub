export const TRIAGE_QUESTION_TYPE = Object.freeze({
  BOOLEAN: 'boolean',
  SINGLE_CHOICE: 'single_choice',
  MULTIPLE_CHOICE: 'multiple_choice',
  NUMBER: 'number',
  TEXT: 'text',
});

export const TRIAGE_QUESTION_TYPE_VALUES = Object.values(TRIAGE_QUESTION_TYPE);

// Controlled answer codes for the structured questionnaire. "unknown" is
// always a valid choice for status-style questions so an owner is never
// forced to guess — the engine treats "unknown" on a red-flag-relevant
// question as missing critical information, never as a reassuring answer.
export const CONSCIOUSNESS_STATUS = Object.freeze({
  NORMAL: 'normal',
  LETHARGIC: 'lethargic',
  UNRESPONSIVE: 'unresponsive',
  UNKNOWN: 'unknown',
});
export const CONSCIOUSNESS_STATUS_VALUES = Object.values(CONSCIOUSNESS_STATUS);

export const BREATHING_STATUS = Object.freeze({
  NORMAL: 'normal',
  LABOURED: 'laboured',
  NOT_BREATHING: 'not_breathing',
  UNKNOWN: 'unknown',
});
export const BREATHING_STATUS_VALUES = Object.values(BREATHING_STATUS);

export const BLEEDING_STATUS = Object.freeze({
  NONE: 'none',
  MINOR: 'minor',
  SEVERE: 'severe',
  UNKNOWN: 'unknown',
});
export const BLEEDING_STATUS_VALUES = Object.values(BLEEDING_STATUS);

export const MOBILITY_STATUS = Object.freeze({
  NORMAL: 'normal',
  DIFFICULTY: 'difficulty',
  UNABLE: 'unable',
  UNKNOWN: 'unknown',
});
export const MOBILITY_STATUS_VALUES = Object.values(MOBILITY_STATUS);

export const TRISTATE_ANSWER = Object.freeze({
  YES: 'yes',
  NO: 'no',
  UNKNOWN: 'unknown',
});
export const TRISTATE_ANSWER_VALUES = Object.values(TRISTATE_ANSWER);

export const SYMPTOM_FREQUENCY = Object.freeze({
  SINGLE_EPISODE: 'single_episode',
  REPEATED: 'repeated',
  CONTINUOUS: 'continuous',
  UNKNOWN: 'unknown',
});
export const SYMPTOM_FREQUENCY_VALUES = Object.values(SYMPTOM_FREQUENCY);

export const PAIN_BEHAVIOUR = Object.freeze({
  NONE: 'none',
  MILD: 'mild',
  SEVERE: 'severe',
  UNKNOWN: 'unknown',
});
export const PAIN_BEHAVIOUR_VALUES = Object.values(PAIN_BEHAVIOUR);

// Controlled symptom codes usable in a triage questionnaire and matched
// against TriageRule.symptomCodes. Deliberately not exhaustive of real
// veterinary symptomatology — this is a prototype decision-support code
// list, not a clinical taxonomy.
export const SYMPTOM_CODE_VALUES = [
  'vomiting',
  'diarrhoea',
  'lethargy',
  'not_eating',
  'not_drinking',
  'limping',
  'swelling',
  'coughing',
  'sneezing',
  'itching',
  'eye_discharge',
  'ear_discharge',
  'pale_gums',
  'collapse',
  'seizure',
  'straining_to_urinate',
  'bloated_abdomen',
  'other',
];
