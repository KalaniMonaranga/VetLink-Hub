import { escapeHtml } from '../../../shared/helpers/escapeHtml.js';
import { renderBaseEmailTemplate } from './baseEmailTemplate.js';
import { renderActionButton, renderPlainTextFooter } from './emailTemplateHelpers.js';

const SUBJECT = 'VetLink-Hub Emergency Request Submitted';

/**
 * Sent to the owner only, when an emergency request is first submitted (no
 * clinic is assigned yet). Deliberately omits description/symptoms — see
 * the same exclusion in emergencyRequest.service.js's admin broadcast — this
 * is owner-authored clinical narrative that must never be emailed.
 */
export const buildEmergencySubmittedEmail = ({ emergencyRequestId, petName, riskLevel, actionUrl }) => {
  const safeRequestId = escapeHtml(emergencyRequestId);
  const safePetName = escapeHtml(petName);
  const safeRiskLevel = escapeHtml(riskLevel);

  const bodyHtml = `
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">Hello,</p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
      Your emergency request for <strong>${safePetName}</strong> has been submitted and we are matching you with nearby clinics.
    </p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
      Emergency request ID: <strong>${safeRequestId}</strong><br />
      Reported urgency: ${safeRiskLevel}
    </p>
    ${renderActionButton('View Request', actionUrl)}
    <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #6b7280;">
      We will notify you as soon as a clinic accepts your request.
    </p>
  `;

  const text = [
    'Hello,',
    '',
    `Your emergency request for ${petName} has been submitted and we are matching you with nearby clinics.`,
    '',
    `Emergency request ID: ${emergencyRequestId}`,
    `Reported urgency: ${riskLevel}`,
    '',
    'We will notify you as soon as a clinic accepts your request.',
    renderPlainTextFooter(),
  ].join('\n');

  return {
    subject: SUBJECT,
    html: renderBaseEmailTemplate({ title: SUBJECT, bodyHtml }),
    text,
  };
};
