import { escapeHtml } from '../../../shared/helpers/escapeHtml.js';
import { renderBaseEmailTemplate } from './baseEmailTemplate.js';
import { renderActionButton, renderPlainTextFooter } from './emailTemplateHelpers.js';

const SUBJECT = 'VetLink-Hub Appointment Confirmation';

/**
 * Sent to both the pet owner and the clinic/veterinarian when a new
 * appointment request is submitted. petName/clinicName/service are
 * server-controlled snapshot values but still escaped defensively, since
 * they ultimately originate from user-editable profile/pet records.
 */
export const buildAppointmentCreatedEmail = ({ appointmentId, petName, clinicName, service, scheduledStart, actionUrl }) => {
  const safeAppointmentId = escapeHtml(appointmentId);
  const safePetName = escapeHtml(petName);
  const safeClinicName = escapeHtml(clinicName);
  const safeService = escapeHtml(service);
  const scheduledText = new Date(scheduledStart).toUTCString();

  const bodyHtml = `
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">Hello,</p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
      An appointment request has been submitted for <strong>${safePetName}</strong> at <strong>${safeClinicName}</strong>.
    </p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
      Appointment ID: <strong>${safeAppointmentId}</strong><br />
      Service: ${safeService}<br />
      Requested time: ${scheduledText}
    </p>
    ${renderActionButton('View Appointment', actionUrl)}
    <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #6b7280;">
      You will receive another email once the appointment is confirmed.
    </p>
  `;

  const text = [
    'Hello,',
    '',
    `An appointment request has been submitted for ${petName} at ${clinicName}.`,
    '',
    `Appointment ID: ${appointmentId}`,
    `Service: ${service}`,
    `Requested time: ${scheduledText}`,
    '',
    'You will receive another email once the appointment is confirmed.',
    renderPlainTextFooter(),
  ].join('\n');

  return {
    subject: SUBJECT,
    html: renderBaseEmailTemplate({ title: SUBJECT, bodyHtml }),
    text,
  };
};
