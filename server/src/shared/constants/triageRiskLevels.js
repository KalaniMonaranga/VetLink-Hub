export const TRIAGE_RISK_LEVEL = Object.freeze({
  LOW: 'low',
  MODERATE: 'moderate',
  HIGH: 'high',
  CRITICAL: 'critical',
});

export const TRIAGE_RISK_LEVEL_VALUES = Object.values(TRIAGE_RISK_LEVEL);

export const TRIAGE_RISK_RANK = Object.freeze({
  low: 1,
  moderate: 2,
  high: 3,
  critical: 4,
});

/**
 * Optional UI color mapping. Never rely on color alone in the interface —
 * always pair with the textual risk-level label (see TRIAGE_RISK_LEVEL).
 */
export const TRIAGE_RISK_LEVEL_COLOR = Object.freeze({
  low: 'green',
  moderate: 'yellow',
  high: 'orange',
  critical: 'red',
});
