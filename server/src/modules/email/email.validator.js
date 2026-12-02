import { ApiError } from '../../core/ApiError.js';
import { EMAIL_MAX_SUBJECT_LENGTH, EMAIL_MAX_BODY_LENGTH } from './email.constants.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isValidEmailAddress = (value) => typeof value === 'string' && EMAIL_PATTERN.test(value.trim());

/**
 * Validates a sendEmail() input before anything touches SMTP. Throws
 * ApiError.badRequest with details on the first violation type found.
 * Sender identity (from/fromName) is never accepted here — it always
 * comes from the trusted emailConfig, never from caller input.
 */
export const validateEmailInput = ({ to, subject, text, html }) => {
  const errors = [];

  if (!isValidEmailAddress(to)) {
    errors.push('A valid recipient email address is required');
  }

  if (!subject || typeof subject !== 'string' || !subject.trim()) {
    errors.push('An email subject is required');
  } else if (subject.length > EMAIL_MAX_SUBJECT_LENGTH) {
    errors.push(`Email subject must not exceed ${EMAIL_MAX_SUBJECT_LENGTH} characters`);
  }

  const hasContent = (typeof text === 'string' && text.trim()) || (typeof html === 'string' && html.trim());
  if (!hasContent) {
    errors.push('Email content (text or html) is required');
  }

  if (typeof text === 'string' && text.length > EMAIL_MAX_BODY_LENGTH) {
    errors.push(`Email text body must not exceed ${EMAIL_MAX_BODY_LENGTH} characters`);
  }
  if (typeof html === 'string' && html.length > EMAIL_MAX_BODY_LENGTH) {
    errors.push(`Email HTML body must not exceed ${EMAIL_MAX_BODY_LENGTH} characters`);
  }

  if (errors.length > 0) {
    throw ApiError.badRequest('Email validation failed', errors);
  }
};
