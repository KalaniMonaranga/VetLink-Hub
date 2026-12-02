import { escapeHtml } from '../../../shared/helpers/escapeHtml.js';
import { renderBaseEmailTemplate } from './baseEmailTemplate.js';
import { renderActionButton, renderPlainTextFooter } from './emailTemplateHelpers.js';

const SUBJECT_BY_DECISION = {
  approved: 'VetLink-Hub Verification Approved',
  rejected: 'VetLink-Hub Verification Rejected',
  more_info_requested: 'VetLink-Hub Verification Requires Changes',
  suspended: 'VetLink-Hub Account Suspended',
};

/**
 * Sent to the veterinarian/provider when an admin makes (or updates) a
 * verification decision. rejectionReason is admin-authored free text and is
 * included since it is the actionable "what to fix" content — but never the
 * underlying verification documents themselves (see task rule: never expose
 * private verification-document links).
 */
export const buildVerificationDecisionEmail = ({ profileType, businessId, decision, rejectionReason, actionUrl }) => {
  const subject = SUBJECT_BY_DECISION[decision] || 'VetLink-Hub Verification Status Updated';
  const roleLabel = profileType === 'veterinarian' ? 'veterinarian' : 'service provider';
  const safeBusinessId = escapeHtml(businessId);
  const safeReason = rejectionReason ? escapeHtml(rejectionReason) : null;

  const decisionMessage =
    decision === 'approved'
      ? `Your ${roleLabel} profile has been approved. You can now start using VetLink-Hub.`
      : decision === 'rejected'
        ? `Your ${roleLabel} profile verification was not approved.`
        : decision === 'suspended'
          ? `Your ${roleLabel} account has been suspended.`
          : `Your ${roleLabel} profile verification requires some changes before it can be approved.`;

  const bodyHtml = `
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">Hello,</p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
      ${escapeHtml(decisionMessage)}
    </p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
      Reference ID: <strong>${safeBusinessId}</strong>
    </p>
    ${safeReason ? `<p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">Reason: ${safeReason}</p>` : ''}
    ${renderActionButton('View Profile', actionUrl)}
  `;

  const text = [
    'Hello,',
    '',
    decisionMessage,
    '',
    `Reference ID: ${businessId}`,
    ...(rejectionReason ? ['', `Reason: ${rejectionReason}`] : []),
    renderPlainTextFooter(),
  ].join('\n');

  return {
    subject,
    html: renderBaseEmailTemplate({ title: subject, bodyHtml }),
    text,
  };
};
