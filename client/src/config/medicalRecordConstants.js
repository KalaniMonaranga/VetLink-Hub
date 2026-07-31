export const RECORD_TYPE_OPTIONS = [
  { value: 'consultation', label: 'Consultation' },
  { value: 'diagnosis', label: 'Diagnosis' },
  { value: 'treatment', label: 'Treatment' },
  { value: 'surgery', label: 'Surgery' },
  { value: 'emergency', label: 'Emergency' },
  { value: 'follow_up', label: 'Follow-up' },
  { value: 'general_note', label: 'General note' },
];

export const RECORD_TYPE_LABELS = RECORD_TYPE_OPTIONS.reduce((acc, option) => {
  acc[option.value] = option.label;
  return acc;
}, {});

export const DIAGNOSIS_STATUS_OPTIONS = [
  { value: 'provisional', label: 'Provisional' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'ruled_out', label: 'Ruled out' },
];

export const DIAGNOSIS_STATUS_LABELS = DIAGNOSIS_STATUS_OPTIONS.reduce((acc, option) => {
  acc[option.value] = option.label;
  return acc;
}, {});

export const MEDICAL_RECORD_STATUS_LABELS = {
  draft: 'Draft',
  signed: 'Signed',
};
