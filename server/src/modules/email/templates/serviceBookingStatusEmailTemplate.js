import { escapeHtml } from '../../../shared/helpers/escapeHtml.js';
import { renderBaseEmailTemplate } from './baseEmailTemplate.js';
import { renderActionButton, renderPlainTextFooter } from './emailTemplateHelpers.js';

const SUBJECT_BY_STATUS_LABEL = {
  accepted: 'Service Booking Accepted',
  rejected: 'VetLink-Hub Service Booking Rejected',
  in_progress: 'VetLink-Hub Service Booking Started',
  completed: 'VetLink-Hub Service Booking Completed',
  cancelled_by_owner: 'Service Booking Cancelled',
  cancelled_by_provider: 'Service Booking Cancelled',
};

export const buildServiceBookingStatusEmail = ({
  serviceBookingId,
  petName,
  serviceTitle,
  statusLabel,
  statusMessage,
  actionUrl,
}) => {
  const subject = SUBJECT_BY_STATUS_LABEL[statusLabel] || 'VetLink-Hub Service Booking Update';
  const safeBookingId = escapeHtml(serviceBookingId);
  const safePetName = escapeHtml(petName);
  const safeServiceTitle = escapeHtml(serviceTitle);
  const safeStatusMessage = escapeHtml(statusMessage);

  const bodyHtml = `
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">Hello,</p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
      ${safeStatusMessage}
    </p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
      Booking ID: <strong>${safeBookingId}</strong><br />
      Pet: ${safePetName}<br />
      Service: ${safeServiceTitle}
    </p>
    ${renderActionButton('View Booking', actionUrl)}
  `;

  const text = [
    'Hello,',
    '',
    statusMessage,
    '',
    `Booking ID: ${serviceBookingId}`,
    `Pet: ${petName}`,
    `Service: ${serviceTitle}`,
    renderPlainTextFooter(),
  ].join('\n');

  return {
    subject,
    html: renderBaseEmailTemplate({ title: subject, bodyHtml }),
    text,
  };
};
