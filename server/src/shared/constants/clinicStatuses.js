export const CLINIC_OPERATIONAL_STATUS = Object.freeze({
  OPEN: 'open',
  CLOSED: 'closed',
  TEMPORARILY_CLOSED: 'temporarily_closed',
});

export const CLINIC_OPERATIONAL_STATUS_VALUES = Object.values(CLINIC_OPERATIONAL_STATUS);

export const CLINIC_CAPACITY_STATUS = Object.freeze({
  AVAILABLE: 'available',
  LIMITED: 'limited',
  FULL: 'full',
});

export const CLINIC_CAPACITY_STATUS_VALUES = Object.values(CLINIC_CAPACITY_STATUS);

export const CLINIC_VERIFICATION_STATUS = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  SUSPENDED: 'suspended',
});

export const CLINIC_VERIFICATION_STATUS_VALUES = Object.values(CLINIC_VERIFICATION_STATUS);

export const CLINIC_STAFF_ROLE = Object.freeze({
  MANAGER: 'manager',
  VETERINARIAN: 'veterinarian',
});

export const CLINIC_STAFF_ROLE_VALUES = Object.values(CLINIC_STAFF_ROLE);

export const CLINIC_STAFF_STATUS = Object.freeze({
  INVITED: 'invited',
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  REMOVED: 'removed',
});

export const CLINIC_STAFF_STATUS_VALUES = Object.values(CLINIC_STAFF_STATUS);

export const DAY_OF_WEEK_VALUES = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];
