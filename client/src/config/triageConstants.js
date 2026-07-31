export const SYMPTOM_CODE_OPTIONS = [
  { value: 'vomiting', label: 'Vomiting' },
  { value: 'diarrhoea', label: 'Diarrhoea' },
  { value: 'lethargy', label: 'Lethargy / low energy' },
  { value: 'not_eating', label: 'Not eating' },
  { value: 'not_drinking', label: 'Not drinking' },
  { value: 'limping', label: 'Limping' },
  { value: 'swelling', label: 'Swelling' },
  { value: 'coughing', label: 'Coughing' },
  { value: 'sneezing', label: 'Sneezing' },
  { value: 'itching', label: 'Itching' },
  { value: 'eye_discharge', label: 'Eye discharge' },
  { value: 'ear_discharge', label: 'Ear discharge' },
  { value: 'pale_gums', label: 'Pale gums' },
  { value: 'collapse', label: 'Collapse' },
  { value: 'seizure', label: 'Seizure' },
  { value: 'straining_to_urinate', label: 'Straining to urinate' },
  { value: 'bloated_abdomen', label: 'Bloated abdomen' },
  { value: 'other', label: 'Other' },
];

export const SPECIES_OPTIONS = [
  { value: 'dog', label: 'Dog' },
  { value: 'cat', label: 'Cat' },
  { value: 'bird', label: 'Bird' },
  { value: 'rabbit', label: 'Rabbit' },
  { value: 'other', label: 'Other' },
];

export const CONSCIOUSNESS_STATUS_OPTIONS = [
  { value: 'normal', label: 'Normal / alert' },
  { value: 'lethargic', label: 'Lethargic / drowsy' },
  { value: 'unresponsive', label: 'Unresponsive' },
  { value: 'unknown', label: 'Unknown' },
];

export const BREATHING_STATUS_OPTIONS = [
  { value: 'normal', label: 'Normal' },
  { value: 'laboured', label: 'Laboured / difficult' },
  { value: 'not_breathing', label: 'Not breathing' },
  { value: 'unknown', label: 'Unknown' },
];

export const BLEEDING_STATUS_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'minor', label: 'Minor' },
  { value: 'severe', label: 'Severe' },
  { value: 'unknown', label: 'Unknown' },
];

export const MOBILITY_STATUS_OPTIONS = [
  { value: 'normal', label: 'Normal' },
  { value: 'difficulty', label: 'Difficulty standing or walking' },
  { value: 'unable', label: 'Unable to stand or walk' },
  { value: 'unknown', label: 'Unknown' },
];

export const PAIN_BEHAVIOUR_OPTIONS = [
  { value: 'none', label: 'No signs of pain' },
  { value: 'mild', label: 'Mild signs of pain' },
  { value: 'severe', label: 'Severe signs of pain' },
  { value: 'unknown', label: 'Unknown' },
];

export const TRISTATE_OPTIONS = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'unknown', label: 'Unknown' },
];

export const SYMPTOM_FREQUENCY_OPTIONS = [
  { value: 'single_episode', label: 'A single episode' },
  { value: 'repeated', label: 'Repeated episodes' },
  { value: 'continuous', label: 'Continuous / ongoing' },
  { value: 'unknown', label: 'Unknown' },
];

export const TRIAGE_RISK_LEVEL_LABELS = {
  low: 'Low urgency',
  moderate: 'Moderate urgency',
  high: 'High urgency',
  critical: 'Critical urgency',
};
