export const CONFLICT_SEVERITY = Object.freeze({
  INFORMATION: 'information',
  WARNING: 'warning',
  CRITICAL: 'critical',
});

export const CONFLICT_SEVERITY_VALUES = Object.values(CONFLICT_SEVERITY);

export const SEVERITY_RANK = Object.freeze({
  none: 0,
  information: 1,
  warning: 2,
  critical: 3,
});
