import { ApiError } from '../../core/ApiError.js';

const PROTECTED_FIELDS = [
  'serviceBookingId',
  'owner',
  'pet',
  'provider',
  'providerProfile',
  'serviceListing',
  'ownerSnapshot',
  'petSnapshot',
  'providerSnapshot',
  'serviceSnapshot',
  'status',
  'acceptedAt',
  'acceptedBy',
  'rejectedAt',
  'rejectedBy',
  'startedAt',
  'completedAt',
  'completedBy',
  'cancelledAt',
  'cancelledBy',
  'paymentStatus',
  'createdAt',
  'updatedAt',
  'isActive',
  '_id',
  '__v',
  // requestedEnd is always derived server-side from the service listing's
  // durationMinutes — never trust a client-supplied end time.
  'requestedEnd',
];

const SERVICE_LISTING_ID_REGEX = /^SRV-\d{6}$/;

export const validateServiceBookingCreateInput = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  const attempted = PROTECTED_FIELDS.filter((field) => field in body);
  if (attempted.length > 0) {
    return next(
      ApiError.forbidden(`The following fields cannot be set directly: ${attempted.join(', ')}`)
    );
  }

  if (!body.serviceListingId || !SERVICE_LISTING_ID_REGEX.test(body.serviceListingId)) {
    errors.push('A valid serviceListingId is required (format: SRV-000000)');
  }

  if (!body.requestedStart || Number.isNaN(new Date(body.requestedStart).getTime())) {
    errors.push('A valid requestedStart is required');
  } else if (new Date(body.requestedStart) <= new Date()) {
    errors.push('requestedStart must be in the future');
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Service booking validation failed', errors));
  }

  req.sanitizedBody = {
    serviceListingId: body.serviceListingId,
    requestedStart: body.requestedStart,
    ownerMessage: body.ownerMessage,
    serviceAddress: body.serviceAddress,
  };

  next();
};

export const validateCancelInput = (req, res, next) => {
  const { cancellationReason } = req.body || {};

  if (!cancellationReason || !cancellationReason.trim()) {
    return next(ApiError.badRequest('A cancellationReason is required'));
  }

  next();
};

export const validateRejectInput = (req, res, next) => {
  const { rejectionReason } = req.body || {};

  if (!rejectionReason || !rejectionReason.trim()) {
    return next(ApiError.badRequest('A rejectionReason is required'));
  }

  next();
};

export const validateServiceBookingIdParam = (req, res, next) => {
  const { serviceBookingId } = req.params;

  if (!serviceBookingId || typeof serviceBookingId !== 'string') {
    return next(ApiError.badRequest('A valid serviceBookingId is required'));
  }

  next();
};
