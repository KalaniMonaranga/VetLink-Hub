export const APPROVAL_STATUS = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  SUSPENDED: 'suspended',
});

export const APPROVAL_STATUS_VALUES = Object.values(APPROVAL_STATUS);

export const ACCOUNT_STATUS = Object.freeze({
  ACTIVE: 'active',
  PENDING: 'pending',
  SUSPENDED: 'suspended',
  REJECTED: 'rejected',
  DEACTIVATED: 'deactivated',
});

export const ACCOUNT_STATUS_VALUES = Object.values(ACCOUNT_STATUS);
