export const PRESCRIPTION_STATUS_LABELS = {
  draft: 'Draft',
  signed: 'Signed',
  cancelled: 'Cancelled',
};

export const CONFLICT_TYPE_LABELS = {
  drug_drug: 'Drug interaction',
  drug_allergy: 'Allergy conflict',
  drug_condition: 'Condition contraindication',
  duplicate_therapy: 'Duplicate medication',
  species_restriction: 'Species restriction',
};

export function formatConflictType(conflictType) {
  if (CONFLICT_TYPE_LABELS[conflictType]) {
    return CONFLICT_TYPE_LABELS[conflictType];
  }
  if (!conflictType) return 'Conflict';
  return conflictType
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export const CONFLICT_SEVERITY_LABELS = {
  information: 'Information',
  warning: 'Warning',
  critical: 'Critical',
};

export const CONFLICT_DISCLAIMER =
  'Conflict checks provide decision support and do not replace the prescribing veterinarian’s clinical judgement.';
