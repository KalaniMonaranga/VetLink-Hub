import { escapeHtml } from '../../../shared/helpers/escapeHtml.js';
import { renderBaseEmailTemplate } from './baseEmailTemplate.js';
import { renderActionButton, renderPlainTextFooter } from './emailTemplateHelpers.js';

const SUBJECT = 'VetLink-Hub Service Booking Created';

export const buildServiceBookingCreatedEmail = ({ serviceBookingId, petName, serviceTitle, providerName, requestedStart, actionUrl }) => {
  const safeBookingId = escapeHtml(serviceBookingId);
  const safePetName = escapeHtml(petName);
  const safeServiceTitle = escapeHtml(serviceTitle);
  const safeProviderName = escapeHtml(providerName);
  const requestedText = new Date(requestedStart).toUTCString();

  const bodyHtml = `
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">Hello,</p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
      A service booking request for <strong>${safePetName}</strong> with <strong>${safeProviderName}</strong> has been submitted.
    </p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
      Booking ID: <strong>${safeBookingId}</strong><br />
      Service: ${safeServiceTitle}<br />
      Requested time: ${requestedText}
    </p>
    ${renderActionButton('View Booking', actionUrl)}
    <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #6b7280;">
      You will receive another email once the provider responds.
    </p>
  `;

  const text = [
    'Hello,',
    '',
    `A service booking request for ${petName} with ${providerName} has been submitted.`,
    '',
    `Booking ID: ${serviceBookingId}`,
    `Service: ${serviceTitle}`,
    `Requested time: ${requestedText}`,
    '',
    'You will receive another email once the provider responds.',
    renderPlainTextFooter(),
  ].join('\n');

  return {
    subject: SUBJECT,
    html: renderBaseEmailTemplate({ title: SUBJECT, bodyHtml }),
    text,
  };
};
