import { escapeHtml } from '../../../shared/helpers/escapeHtml.js';
import { renderBaseEmailTemplate } from './baseEmailTemplate.js';
import { renderActionButton, renderPlainTextFooter } from './emailTemplateHelpers.js';

const SUBJECT = 'Reset Your VetLink-Hub Password';

/**
 * resetUrl embeds the raw, one-time reset token as a query parameter and
 * must never be logged — only ever placed in this email. escapeHtml is
 * applied defensively even though renderActionButton also escapes its own
 * url/label internally, since resetUrl is echoed a second time in the
 * plain-text fallback body.
 */
export const buildPasswordResetEmail = ({ resetUrl, expiresInMinutes }) => {
  const safeUrl = escapeHtml(resetUrl);

  const bodyHtml = `
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">Hello,</p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
      We received a request to reset your VetLink-Hub password.
    </p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
      Use the link below to create a new password:
    </p>
    ${renderActionButton('Reset Password', resetUrl)}
    <p style="margin: 0 0 16px; font-size: 13px; line-height: 1.6; color: #6b7280;">
      If the button above doesn't work, copy and paste this link into your browser:<br />
      <a href="${safeUrl}" style="color: #7c3aed; word-break: break-all;">${safeUrl}</a>
    </p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
      This link will expire in ${expiresInMinutes} minutes and can only be used once.
    </p>
    <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #6b7280;">
      If you did not request this change, you can safely ignore this email.
    </p>
  `;

  const text = [
    'Hello,',
    '',
    'We received a request to reset your VetLink-Hub password.',
    '',
    'Use the link below to create a new password:',
    resetUrl,
    '',
    `This link will expire in ${expiresInMinutes} minutes and can only be used once.`,
    '',
    'If you did not request this change, you can safely ignore this email.',
    renderPlainTextFooter(),
  ].join('\n');

  return {
    subject: SUBJECT,
    html: renderBaseEmailTemplate({ title: SUBJECT, bodyHtml }),
    text,
  };
};
