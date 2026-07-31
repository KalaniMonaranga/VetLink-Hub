export const EMERGENCY_REQUEST_STATUS = Object.freeze({
  PENDING: 'pending',
  MATCHING: 'matching',
  MATCHED: 'matched',
  CLINIC_SELECTED: 'clinic_selected',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  EN_ROUTE: 'en_route',
  ARRIVED: 'arrived',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
});

export const EMERGENCY_REQUEST_STATUS_VALUES = Object.values(EMERGENCY_REQUEST_STATUS);

export const OWNER_REPORTED_URGENCY = Object.freeze({
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
});

export const OWNER_REPORTED_URGENCY_VALUES = Object.values(OWNER_REPORTED_URGENCY);

const S = EMERGENCY_REQUEST_STATUS;

export const ALLOWED_STATUS_TRANSITIONS = Object.freeze({
  [S.PENDING]: [S.MATCHING, S.CANCELLED],
  [S.MATCHING]: [S.MATCHED, S.CANCELLED],
  [S.MATCHED]: [S.CLINIC_SELECTED, S.MATCHING, S.CANCELLED],
  [S.CLINIC_SELECTED]: [S.ACCEPTED, S.REJECTED, S.CANCELLED],
  [S.ACCEPTED]: [S.EN_ROUTE],
  [S.EN_ROUTE]: [S.ARRIVED],
  [S.ARRIVED]: [S.COMPLETED],
  [S.REJECTED]: [],
  [S.COMPLETED]: [],
  [S.CANCELLED]: [],
});

export const OWNER_CANCELLABLE_STATUSES = [S.PENDING, S.MATCHING, S.MATCHED, S.CLINIC_SELECTED];
