import { ApiError } from '../../core/ApiError.js';

const PROVIDER_TYPE_VALUES = [
  'adoption_center',
  'caretaker',
  'daycare',
  'boarding',
  'grooming',
  'trainer',
  'transport',
  'pet_store',
];

const PROTECTED_FIELDS = [
  'providerId',
  'user',
  'verificationStatus',
  'reviewedBy',
  'reviewedAt',
  'submittedAt',
  'rejectionReason',
  '_id',
  '__v',
  'createdAt',
  'updatedAt',
];

const ALLOWED_ADDRESS_FIELDS = [
  'addressLine1',
  'addressLine2',
  'city',
  'district',
  'postalCode',
  'country',
];

const ALLOWED_UPDATE_FIELDS = [
  'businessName',
  'providerType',
  'registrationNumber',
  'description',
  'phone',
  'address',
];

export const validateProviderUpdateInput = (req, res, next) => {
  const body = req.body || {};

  const attemptedProtectedFields = PROTECTED_FIELDS.filter((field) => field in body);
  if (attemptedProtectedFields.length > 0) {
    return next(
      ApiError.forbidden(
        `The following fields cannot be modified: ${attemptedProtectedFields.join(', ')}`
      )
    );
  }

  const errors = [];
  const { providerType, address } = body;

  if (providerType !== undefined && !PROVIDER_TYPE_VALUES.includes(providerType)) {
    errors.push(`Provider type must be one of: ${PROVIDER_TYPE_VALUES.join(', ')}`);
  }

  if (errors.length > 0) {
    return next(ApiError.badRequest('Provider profile validation failed', errors));
  }

  const sanitized = Object.fromEntries(
    Object.entries(body).filter(([key]) => ALLOWED_UPDATE_FIELDS.includes(key))
  );

  if (address !== undefined) {
    sanitized.address = Object.fromEntries(
      Object.entries(address || {}).filter(([key]) => ALLOWED_ADDRESS_FIELDS.includes(key))
    );
  }

  req.sanitizedBody = sanitized;
  next();
};
