export const RECORD_TYPE = Object.freeze({
  CONSULTATION: 'consultation',
  DIAGNOSIS: 'diagnosis',
  TREATMENT: 'treatment',
  SURGERY: 'surgery',
  EMERGENCY: 'emergency',
  FOLLOW_UP: 'follow_up',
  GENERAL_NOTE: 'general_note',
});

export const RECORD_TYPE_VALUES = Object.values(RECORD_TYPE);

export const DIAGNOSIS_STATUS = Object.freeze({
  PROVISIONAL: 'provisional',
  CONFIRMED: 'confirmed',
  RULED_OUT: 'ruled_out',
});

export const DIAGNOSIS_STATUS_VALUES = Object.values(DIAGNOSIS_STATUS);
