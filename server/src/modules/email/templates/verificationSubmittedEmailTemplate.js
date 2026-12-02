import { escapeHtml } from '../../../shared/helpers/escapeHtml.js';
import { renderBaseEmailTemplate } from './baseEmailTemplate.js';
import { renderPlainTextFooter } from './emailTemplateHelpers.js';

const SUBJECT = 'VetLink-Hub Verification Submitted';

/**
 * Sent to the veterinarian/provider when they submit their profile for
 * admin review. No action link — nothing for the recipient to do until a
 * decision is made — and no document links, per the "do not attach or
 * expose private verification documents" rule.
 */
export const buildVerificationSubmittedEmail = ({ profileType, businessId }) => {
  const roleLabel = profileType === 'veterinarian' ? 'veterinarian' : 'service provider';
  const safeBusinessId = escapeHtml(businessId);

  const bodyHtml = `
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">Hello,</p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
      Thank you for submitting your ${roleLabel} profile for verification. Our team will review it shortly.
    </p>
    <p style="margin: 0; font-size: 15px; line-height: 1.6;">
      Reference ID: <strong>${safeBusinessId}</strong>
    </p>
  `;

  const text = [
    'Hello,',
    '',
    `Thank you for submitting your ${roleLabel} profile for verification. Our team will review it shortly.`,
    '',
    `Reference ID: ${businessId}`,
    renderPlainTextFooter(),
  ].join('\n');

  return {
    subject: SUBJECT,
    html: renderBaseEmailTemplate({ title: SUBJECT, bodyHtml }),
    text,
  };
};
