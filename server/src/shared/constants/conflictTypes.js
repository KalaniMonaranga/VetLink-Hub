export const CONFLICT_TYPE = Object.freeze({
  DRUG_DRUG: 'drug_drug',
  DRUG_ALLERGY: 'drug_allergy',
  DRUG_CONDITION: 'drug_condition',
  DUPLICATE_THERAPY: 'duplicate_therapy',
  SPECIES_RESTRICTION: 'species_restriction',
});

export const CONFLICT_TYPE_VALUES = Object.values(CONFLICT_TYPE);

export const CONFLICT_ALERT_STATUS = Object.freeze({
  OPEN: 'open',
  ACKNOWLEDGED: 'acknowledged',
  RESOLVED: 'resolved',
  DISMISSED: 'dismissed',
});

export const CONFLICT_ALERT_STATUS_VALUES = Object.values(CONFLICT_ALERT_STATUS);
