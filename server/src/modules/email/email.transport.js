import nodemailer from 'nodemailer';
import { emailConfig } from '../../config/email.js';

let cachedTransporter = null;

// Built lazily (not at import time) so environments with EMAIL_ENABLED=false
// or incomplete SMTP config never construct a transporter at all.
const getTransporter = () => {
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: emailConfig.host,
      port: emailConfig.port,
      secure: emailConfig.secure,
      auth: {
        user: emailConfig.user,
        pass: emailConfig.password,
      },
      connectionTimeout: emailConfig.timeoutMs,
      greetingTimeout: emailConfig.timeoutMs,
      socketTimeout: emailConfig.timeoutMs,
    });
  }
  return cachedTransporter;
};

/**
 * Thin wrapper around nodemailer's transporter.sendMail. tests/mocks/
 * emailMock.js mocks this export directly as the primary test seam, but
 * this hard NODE_ENV guard is a second, independent line of defense: even
 * if a mock fails to apply for any reason, a real SMTP connection must
 * never be attempted while running the automated test suite.
 */
export const sendMail = async (message) => {
  if (process.env.NODE_ENV === 'test') {
    throw new Error(
      'email.transport.js.sendMail was called for real during NODE_ENV=test — this should always be mocked (see tests/mocks/emailMock.js).'
    );
  }
  return getTransporter().sendMail(message);
};
