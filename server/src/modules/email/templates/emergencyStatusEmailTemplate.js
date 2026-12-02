import { escapeHtml } from '../../../shared/helpers/escapeHtml.js';
import { renderBaseEmailTemplate } from './baseEmailTemplate.js';
import { renderActionButton, renderPlainTextFooter } from './emailTemplateHelpers.js';

const SUBJECT_BY_STATUS_LABEL = {
  clinic_selected: 'VetLink-Hub Emergency Request — Clinic Selected',
  accepted: 'Emergency Request Accepted',
  rejected: 'VetLink-Hub Emergency Request Rejected',
  en_route: 'Emergency Request Status Updated',
  arrived: 'Emergency Request Status Updated',
  completed: 'VetLink-Hub Emergency Request Completed',
  cancelled: 'VetLink-Hub Emergency Request Cancelled',
};

/**
 * Shared template for emergency status changes after submission. Only
 * business-safe fields are included — no clinical notes, no full addresses,
 * matching the exclusions already enforced in the admin Socket.IO broadcast
 * (emergencyRequest.service.js's buildAdminEmergencySummary).
 */
export const buildEmergencyStatusEmail = ({
  emergencyRequestId,
  petName,
  statusLabel,
  statusMessage,
  clinicName,
  actionUrl,
}) => {
  const subject = SUBJECT_BY_STATUS_LABEL[statusLabel] || 'Emergency Request Status Updated';
  const safeRequestId = escapeHtml(emergencyRequestId);
  const safePetName = escapeHtml(petName);
  const safeStatusMessage = escapeHtml(statusMessage);
  const safeClinicName = clinicName ? escapeHtml(clinicName) : null;

  const bodyHtml = `
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">Hello,</p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
      ${safeStatusMessage}
    </p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
      Emergency request ID: <strong>${safeRequestId}</strong><br />
      Pet: ${safePetName}
      ${safeClinicName ? `<br />Clinic: ${safeClinicName}` : ''}
    </p>
    ${renderActionButton('View Request', actionUrl)}
  `;

  const text = [
    'Hello,',
    '',
    statusMessage,
    '',
    `Emergency request ID: ${emergencyRequestId}`,
    `Pet: ${petName}`,
    ...(clinicName ? [`Clinic: ${clinicName}`] : []),
    renderPlainTextFooter(),
  ].join('\n');

  return {
    subject,
    html: renderBaseEmailTemplate({ title: subject, bodyHtml }),
    text,
  };
};
