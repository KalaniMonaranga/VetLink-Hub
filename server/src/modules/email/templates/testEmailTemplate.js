import { escapeHtml } from '../../../shared/helpers/escapeHtml.js';
import { renderBaseEmailTemplate } from './baseEmailTemplate.js';
import { renderPlainTextFooter } from './emailTemplateHelpers.js';

const SUBJECT = 'VetLink-Hub Email Configuration Test';

/**
 * Confirms the SMTP configuration works end-to-end. recipientEmail is
 * echoed back into the body so a developer can visually confirm the
 * message reached the address they intended (e.g. inside a Mailtrap
 * Sandbox inbox) — it is escaped like any other dynamic template value.
 */
export const buildTestEmail = ({ recipientEmail }) => {
  const safeRecipient = escapeHtml(recipientEmail);

  const bodyHtml = `
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">Hello,</p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
      This is a test email from the VetLink-Hub development system, sent to <strong>${safeRecipient}</strong>.
    </p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
      The SMTP configuration is working correctly.
    </p>
    <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #6b7280;">
      This email was generated in a development environment. If you did not expect this message, you can safely ignore it.
    </p>
  `;

  const text = [
    'Hello,',
    '',
    `This is a test email from the VetLink-Hub development system, sent to ${recipientEmail}.`,
    '',
    'The SMTP configuration is working correctly.',
    '',
    'This email was generated in a development environment. If you did not expect this message, you can safely ignore it.',
    renderPlainTextFooter(),
  ].join('\n');

  return {
    subject: SUBJECT,
    html: renderBaseEmailTemplate({ title: SUBJECT, bodyHtml }),
    text,
  };
};
