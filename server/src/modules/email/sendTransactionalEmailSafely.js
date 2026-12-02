import { logger } from '../../config/logger.js';
import { sendEmail } from './email.service.js';

/**
 * Wraps sendEmail for call sites where the underlying business operation
 * (appointment/emergency/booking/verification write) has already committed
 * and must never be rolled back or reported as failed just because the
 * notification email could not be sent. Mirrors writeAuditLog's
 * try/catch-and-swallow shape: always resolves, never throws, and only logs
 * safe, non-identifying metadata (template name + event) — never the
 * recipient address, subject, or body.
 */
export const sendTransactionalEmailSafely = async ({ to, subject, html, text, templateName, metadata }) => {
  try {
    return await sendEmail({ to, subject, html, text, templateName, metadata });
  } catch (error) {
    logger.error('Transactional email failed to send', {
      event: 'transactional_email_failed',
      template: templateName,
      errorMessage: error.message,
    });
    return { accepted: false, skipped: false, reason: 'send_failed' };
  }
};
