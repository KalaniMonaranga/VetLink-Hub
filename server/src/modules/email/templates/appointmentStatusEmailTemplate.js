import { escapeHtml } from '../../../shared/helpers/escapeHtml.js';
import { renderBaseEmailTemplate } from './baseEmailTemplate.js';
import { renderActionButton, renderPlainTextFooter } from './emailTemplateHelpers.js';

const SUBJECT_BY_STATUS_LABEL = {
  confirmed: 'VetLink-Hub Appointment Confirmed',
  rescheduled: 'VetLink-Hub Appointment Rescheduled',
  cancelled: 'VetLink-Hub Appointment Cancelled',
  rejected: 'VetLink-Hub Appointment Rejected',
  completed: 'VetLink-Hub Appointment Completed',
  no_show: 'VetLink-Hub Appointment Marked as No-Show',
};

/**
 * Shared template for every appointment status transition after creation
 * (confirmed/rescheduled/cancelled/rejected/completed/no-show). statusLabel
 * picks the subject; statusMessage is the one server-authored sentence
 * describing what happened, never raw clinical notes.
 */
export const buildAppointmentStatusEmail = ({
  appointmentId,
  petName,
  clinicName,
  statusLabel,
  statusMessage,
  scheduledStart,
  actionUrl,
}) => {
  const subject = SUBJECT_BY_STATUS_LABEL[statusLabel] || 'VetLink-Hub Appointment Update';
  const safeAppointmentId = escapeHtml(appointmentId);
  const safePetName = escapeHtml(petName);
  const safeClinicName = escapeHtml(clinicName);
  const safeStatusMessage = escapeHtml(statusMessage);
  const scheduledText = new Date(scheduledStart).toUTCString();

  const bodyHtml = `
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">Hello,</p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
      ${safeStatusMessage}
    </p>
    <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6;">
      Appointment ID: <strong>${safeAppointmentId}</strong><br />
      Pet: ${safePetName}<br />
      Clinic: ${safeClinicName}<br />
      Scheduled time: ${scheduledText}
    </p>
    ${renderActionButton('View Appointment', actionUrl)}
  `;

  const text = [
    'Hello,',
    '',
    statusMessage,
    '',
    `Appointment ID: ${appointmentId}`,
    `Pet: ${petName}`,
    `Clinic: ${clinicName}`,
    `Scheduled time: ${scheduledText}`,
    renderPlainTextFooter(),
  ].join('\n');

  return {
    subject,
    html: renderBaseEmailTemplate({ title: subject, bodyHtml }),
    text,
  };
};
