export const ADOPTION_LISTING_STATUS = Object.freeze({
  DRAFT: 'draft',
  PUBLISHED: 'published',
  RESERVED: 'reserved',
  ADOPTED: 'adopted',
  CLOSED: 'closed',
});

export const ADOPTION_LISTING_STATUS_VALUES = Object.values(ADOPTION_LISTING_STATUS);

export const ADOPTION_APPLICATION_STATUS = Object.freeze({
  SUBMITTED: 'submitted',
  UNDER_REVIEW: 'under_review',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
});

export const ADOPTION_APPLICATION_STATUS_VALUES = Object.values(ADOPTION_APPLICATION_STATUS);

const A = ADOPTION_APPLICATION_STATUS;

export const ALLOWED_APPLICATION_TRANSITIONS = Object.freeze({
  [A.SUBMITTED]: [A.UNDER_REVIEW, A.APPROVED, A.REJECTED, A.WITHDRAWN],
  [A.UNDER_REVIEW]: [A.APPROVED, A.REJECTED, A.WITHDRAWN],
  [A.APPROVED]: [],
  [A.REJECTED]: [],
  [A.WITHDRAWN]: [],
});

export const ACTIVE_APPLICATION_STATUSES = [A.SUBMITTED, A.UNDER_REVIEW];
