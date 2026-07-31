export const VACCINATION_SOURCE = Object.freeze({
  VETERINARIAN_RECORDED: 'veterinarian_recorded',
  IMPORTED_HISTORY: 'imported_history',
  OWNER_REPORTED: 'owner_reported',
});

export const VACCINATION_SOURCE_VALUES = Object.values(VACCINATION_SOURCE);

export const VACCINATION_VERIFICATION_STATUS = Object.freeze({
  VERIFIED: 'verified',
  UNVERIFIED: 'unverified',
});

export const VACCINATION_VERIFICATION_STATUS_VALUES = Object.values(
  VACCINATION_VERIFICATION_STATUS
);
