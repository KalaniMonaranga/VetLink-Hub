export const TRIAGE_ASSESSMENT_STATUS = Object.freeze({
  COMPLETED: 'completed',
  INSUFFICIENT_INFORMATION: 'insufficient_information',
  SUPERSEDED: 'superseded',
});

export const TRIAGE_ASSESSMENT_STATUS_VALUES = Object.values(TRIAGE_ASSESSMENT_STATUS);

export const TRIAGE_ASSESSMENT_SOURCE = Object.freeze({
  PUBLIC: 'public',
  AUTHENTICATED_OWNER: 'authenticated_owner',
  EMERGENCY_REQUEST: 'emergency_request',
});

export const TRIAGE_ASSESSMENT_SOURCE_VALUES = Object.values(TRIAGE_ASSESSMENT_SOURCE);
