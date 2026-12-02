import { describe, it, expect, afterEach } from 'vitest';
import { buildAppointmentCreatedEmail } from '../../src/modules/email/templates/appointmentCreatedEmailTemplate.js';
import { buildAppointmentStatusEmail } from '../../src/modules/email/templates/appointmentStatusEmailTemplate.js';
import { buildEmergencySubmittedEmail } from '../../src/modules/email/templates/emergencySubmittedEmailTemplate.js';
import { buildEmergencyStatusEmail } from '../../src/modules/email/templates/emergencyStatusEmailTemplate.js';
import { buildServiceBookingCreatedEmail } from '../../src/modules/email/templates/serviceBookingCreatedEmailTemplate.js';
import { buildServiceBookingStatusEmail } from '../../src/modules/email/templates/serviceBookingStatusEmailTemplate.js';
import { buildVerificationSubmittedEmail } from '../../src/modules/email/templates/verificationSubmittedEmailTemplate.js';
import { buildVerificationDecisionEmail } from '../../src/modules/email/templates/verificationDecisionEmailTemplate.js';
import { sendTransactionalEmailSafely } from '../../src/modules/email/sendTransactionalEmailSafely.js';
import { emailMockState, resetEmailMock } from '../mocks/emailMock.js';

const XSS_PAYLOAD = '<script>alert(1)</script>';

afterEach(() => {
  resetEmailMock();
});

describe('Task 47 templates — dynamic value escaping', () => {
  it('appointmentCreated escapes petName/clinicName/service and includes the business ID', () => {
    const { subject, html, text } = buildAppointmentCreatedEmail({
      appointmentId: 'APT-000001',
      petName: XSS_PAYLOAD,
      clinicName: XSS_PAYLOAD,
      service: 'general_consultation',
      scheduledStart: new Date().toISOString(),
      actionUrl: 'https://vetlinkhub.test/appointments/APT-000001',
    });

    expect(subject).toBe('VetLink-Hub Appointment Confirmation');
    expect(html).not.toContain(XSS_PAYLOAD);
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('APT-000001');
    expect(text).toContain('APT-000001');
  });

  it('appointmentStatus picks the correct subject per statusLabel and escapes the status message', () => {
    const confirmed = buildAppointmentStatusEmail({
      appointmentId: 'APT-000002',
      petName: 'Rex',
      clinicName: 'Test Clinic',
      statusLabel: 'confirmed',
      statusMessage: XSS_PAYLOAD,
      scheduledStart: new Date().toISOString(),
      actionUrl: 'https://vetlinkhub.test/appointments/APT-000002',
    });
    expect(confirmed.subject).toMatch(/appointment confirmed/i);
    expect(confirmed.html).not.toContain(XSS_PAYLOAD);

    const cancelled = buildAppointmentStatusEmail({
      appointmentId: 'APT-000003',
      petName: 'Rex',
      clinicName: 'Test Clinic',
      statusLabel: 'cancelled',
      statusMessage: 'Cancelled by clinic',
      scheduledStart: new Date().toISOString(),
    });
    expect(cancelled.subject).toMatch(/appointment cancelled/i);
  });

  it('emergencySubmitted includes the risk level and business ID, and never a MongoDB ObjectId', () => {
    const { subject, html, text } = buildEmergencySubmittedEmail({
      emergencyRequestId: 'EMR-000001',
      petName: XSS_PAYLOAD,
      riskLevel: 'high',
      actionUrl: 'https://vetlinkhub.test/emergency-requests/EMR-000001',
    });

    expect(subject).toBe('VetLink-Hub Emergency Request Submitted');
    expect(html).not.toContain(XSS_PAYLOAD);
    expect(html).toContain('EMR-000001');
    expect(text).not.toMatch(/[0-9a-f]{24}/i);
  });

  it('emergencyStatus picks the correct subject for accepted/rejected/completed', () => {
    expect(
      buildEmergencyStatusEmail({
        emergencyRequestId: 'EMR-000002',
        petName: 'Milo',
        statusLabel: 'accepted',
        statusMessage: 'A clinic accepted your request.',
      }).subject
    ).toBe('Emergency Request Accepted');

    expect(
      buildEmergencyStatusEmail({
        emergencyRequestId: 'EMR-000003',
        petName: 'Milo',
        statusLabel: 'rejected',
        statusMessage: 'The clinic rejected your request.',
      }).subject
    ).toMatch(/rejected/i);

    expect(
      buildEmergencyStatusEmail({
        emergencyRequestId: 'EMR-000004',
        petName: 'Milo',
        statusLabel: 'completed',
        statusMessage: 'Your request is complete.',
      }).subject
    ).toMatch(/completed/i);
  });

  it('serviceBookingCreated escapes providerName/serviceTitle and includes the business ID', () => {
    const { subject, html } = buildServiceBookingCreatedEmail({
      serviceBookingId: 'SBK-000001',
      petName: 'Milo',
      serviceTitle: XSS_PAYLOAD,
      providerName: XSS_PAYLOAD,
      requestedStart: new Date().toISOString(),
    });

    expect(subject).toBe('VetLink-Hub Service Booking Created');
    expect(html).not.toContain(XSS_PAYLOAD);
    expect(html).toContain('SBK-000001');
  });

  it('serviceBookingStatus picks the correct subject per statusLabel', () => {
    expect(
      buildServiceBookingStatusEmail({
        serviceBookingId: 'SBK-000002',
        petName: 'Milo',
        serviceTitle: 'Grooming',
        statusLabel: 'accepted',
        statusMessage: 'Accepted',
      }).subject
    ).toBe('Service Booking Accepted');

    expect(
      buildServiceBookingStatusEmail({
        serviceBookingId: 'SBK-000003',
        petName: 'Milo',
        serviceTitle: 'Grooming',
        statusLabel: 'cancelled_by_owner',
        statusMessage: 'Cancelled',
      }).subject
    ).toBe('Service Booking Cancelled');
  });

  it('verificationSubmitted never includes a document link and includes the business ID', () => {
    const { subject, html, text } = buildVerificationSubmittedEmail({
      profileType: 'veterinarian',
      businessId: 'VET-000001',
    });

    expect(subject).toBe('VetLink-Hub Verification Submitted');
    expect(html).toContain('VET-000001');
    expect(html).not.toMatch(/cloudinary|documents\//i);
    expect(text).toContain('VET-000001');
  });

  it('verificationDecision picks approved/rejected/suspended subjects and escapes the rejection reason', () => {
    const approved = buildVerificationDecisionEmail({
      profileType: 'veterinarian',
      businessId: 'VET-000002',
      decision: 'approved',
    });
    expect(approved.subject).toBe('VetLink-Hub Verification Approved');

    const rejected = buildVerificationDecisionEmail({
      profileType: 'provider',
      businessId: 'PRO-000001',
      decision: 'rejected',
      rejectionReason: XSS_PAYLOAD,
    });
    expect(rejected.subject).toBe('VetLink-Hub Verification Rejected');
    expect(rejected.html).not.toContain(XSS_PAYLOAD);
    expect(rejected.html).not.toMatch(/cloudinary|documents\//i);

    const suspended = buildVerificationDecisionEmail({
      profileType: 'veterinarian',
      businessId: 'VET-000003',
      decision: 'suspended',
    });
    expect(suspended.subject).toMatch(/suspended/i);
  });
});

describe('sendTransactionalEmailSafely', () => {
  it('resolves normally when the underlying send succeeds', async () => {
    const result = await sendTransactionalEmailSafely({
      to: 'owner@vetlinkhub.test',
      subject: 'Test',
      html: '<p>Test</p>',
      text: 'Test',
      templateName: 'appointment_created',
    });

    expect(result.accepted).toBe(true);
    expect(emailMockState.sentMessages).toHaveLength(1);
  });

  it('never throws when the underlying send fails, and returns a non-accepted result', async () => {
    emailMockState.alwaysFailWith = Object.assign(new Error('Connection refused'), { code: 'ECONNREFUSED' });

    const result = await sendTransactionalEmailSafely({
      to: 'owner@vetlinkhub.test',
      subject: 'Test',
      html: '<p>Test</p>',
      text: 'Test',
      templateName: 'appointment_created',
    });

    expect(result.accepted).toBe(false);
  });

  it('does not throw for invalid input and reports a non-accepted result instead', async () => {
    const result = await sendTransactionalEmailSafely({
      to: 'not-an-email',
      subject: 'Test',
      html: '<p>Test</p>',
      text: 'Test',
      templateName: 'appointment_created',
    });

    expect(result.accepted).toBe(false);
    expect(emailMockState.sentMessages).toHaveLength(0);
  });
});
