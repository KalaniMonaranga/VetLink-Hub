export const EMAIL_MAX_SUBJECT_LENGTH = 200;
export const EMAIL_MAX_BODY_LENGTH = 200000;

export const EMAIL_TEMPLATE_NAMES = {
  TEST_EMAIL: 'test_email',
  PASSWORD_RESET: 'password_reset',

  APPOINTMENT_CREATED: 'appointment_created',
  APPOINTMENT_STATUS: 'appointment_status',

  EMERGENCY_SUBMITTED: 'emergency_submitted',
  EMERGENCY_STATUS: 'emergency_status',

  SERVICE_BOOKING_CREATED: 'service_booking_created',
  SERVICE_BOOKING_STATUS: 'service_booking_status',

  VERIFICATION_SUBMITTED: 'verification_submitted',
  VERIFICATION_DECISION: 'verification_decision',
};

// nodemailer/SMTP error codes that represent a transient condition worth
// retrying (connection-level or timeout failures). Anything else — bad
// auth, rejected recipients, malformed input — is permanent and must not
// be retried.
export const RETRYABLE_SMTP_ERROR_CODES = [
  'ETIMEDOUT',
  'ECONNECTION',
  'ECONNRESET',
  'ESOCKET',
  'EDNS',
];
