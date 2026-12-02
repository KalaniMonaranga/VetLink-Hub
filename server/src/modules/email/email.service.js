import { emailConfig as defaultEmailConfig } from '../../config/email.js';
import { logger } from '../../config/logger.js';
import { ApiError } from '../../core/ApiError.js';
import { sendMail as defaultSendMail } from './email.transport.js';
import { validateEmailInput } from './email.validator.js';
import { RETRYABLE_SMTP_ERROR_CODES } from './email.constants.js';

const RETRY_DELAY_MS = 300;

const recipientDomain = (address) => {
  const at = address.lastIndexOf('@');
  return at === -1 ? 'unknown' : address.slice(at + 1);
};

const isRetryableError = (error) => RETRYABLE_SMTP_ERROR_CODES.includes(error?.code);

// Never rethrows the raw SMTP/nodemailer error — it may embed connection
// strings or other transport internals — only a safe generic message,
// mirroring config/nominatim.js's normalizeNominatimError pattern.
const normalizeEmailError = (error, template) => {
  logger.error('Email send failed', {
    event: 'email_send_failed',
    template,
    errorCode: error?.code || 'UNKNOWN',
  });
  return ApiError.internal('The email service is temporarily unavailable. Please try again later.');
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const sendWithRetry = async (message, template, config, sendMailFn) => {
  const maxAttempts = config.maxRetries + 1;
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await sendMailFn(message);
    } catch (error) {
      lastError = error;
      const attemptsRemaining = attempt < maxAttempts;
      if (!attemptsRemaining || !isRetryableError(error)) {
        throw error;
      }
      await wait(RETRY_DELAY_MS);
    }
  }

  throw lastError;
};

/**
 * The single reusable entry point for sending any transactional email.
 * Sender identity is always the trusted config's from/fromName — callers
 * cannot override it. Returns a disabled-skip result when EMAIL_ENABLED is
 * false, instead of throwing, so callers (and local dev/test runs without
 * SMTP credentials) never need special-case error handling.
 *
 * `config` and `sendMailFn` default to the real environment-driven
 * emailConfig and the real SMTP transport, and exist as parameters purely
 * so automated tests can exercise enabled/disabled behaviour, retries, and
 * failure handling by passing plain substitutes directly — without
 * relying on vi.mock's module-registry hoisting, which proved unreliable
 * for a module (email.transport.js) imported by only one test file under
 * this project's isolate:false/coverage-instrumented Vitest setup (see
 * email.test.js for the full history of that investigation).
 */
export const sendEmail = async (
  { to, subject, text, html, replyTo, templateName, metadata },
  config = defaultEmailConfig,
  sendMailFn = defaultSendMail
) => {
  if (!config.enabled) {
    return { accepted: false, skipped: true, reason: 'email_disabled' };
  }

  validateEmailInput({ to, subject, text, html });

  const message = {
    from: `"${config.fromName}" <${config.fromAddress}>`,
    to,
    subject,
    text,
    html,
    replyTo: replyTo || config.replyTo,
  };

  try {
    const info = await sendWithRetry(message, templateName, config, sendMailFn);

    logger.info('Email sent', {
      event: 'email_send_success',
      template: templateName,
      recipientDomain: recipientDomain(to),
      messageId: info?.messageId,
      ...(metadata && typeof metadata === 'object' ? metadata : {}),
    });

    return {
      accepted: true,
      messageId: info?.messageId,
      provider: config.provider,
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw normalizeEmailError(error, templateName);
  }
};
