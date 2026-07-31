import { ApiError } from '../../core/ApiError.js';

const ALLOWED_ADDRESS_FIELDS = [
  'addressLine1',
  'addressLine2',
  'city',
  'district',
  'postalCode',
  'country',
];

const ALLOWED_EMERGENCY_CONTACT_FIELDS = ['name', 'relationship', 'phone'];

const ALLOWED_NOTIFICATION_FIELDS = [
  'vaccinationReminders',
  'medicationReminders',
  'appointmentReminders',
  'emailNotifications',
];

const pickAllowed = (source, allowedFields) => {
  if (!source || typeof source !== 'object') return undefined;

  return Object.fromEntries(
    Object.entries(source).filter(([key]) => allowedFields.includes(key))
  );
};

export const validateOwnerUpdateInput = (req, res, next) => {
  const { address, emergencyContact, notificationPreferences } = req.body;

  const sanitized = {};

  if (address !== undefined) {
    sanitized.address = pickAllowed(address, ALLOWED_ADDRESS_FIELDS);
  }

  if (emergencyContact !== undefined) {
    sanitized.emergencyContact = pickAllowed(
      emergencyContact,
      ALLOWED_EMERGENCY_CONTACT_FIELDS
    );
  }

  if (notificationPreferences !== undefined) {
    sanitized.notificationPreferences = pickAllowed(
      notificationPreferences,
      ALLOWED_NOTIFICATION_FIELDS
    );
  }

  if (Object.keys(sanitized).length === 0) {
    return next(ApiError.badRequest('No valid fields provided for update'));
  }

  req.sanitizedBody = sanitized;
  next();
};
