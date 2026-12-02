import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import {
  registerOwner,
  registerApprovedClinicWithManager,
  registerApprovedProvider,
  registerAdminDirectly,
  setupWeeklyAvailabilityAndGetSlot,
  setupFullWeekProviderAvailability,
} from '../helpers/authTestHelper.js';
import {
  buildPetPayload,
  buildEmergencyRequestPayload,
  buildServiceListingPayload,
  buildServiceBookingPayload,
  buildVeterinarianPayload,
  buildVeterinarianProfilePayload,
  buildProviderPayload,
} from '../helpers/factoryHelper.js';
import { emailMockState } from '../mocks/emailMock.js';

const SERVICE = 'general_consultation';

const createPetForOwner = async (ownerToken, overrides = {}) => {
  const request = await getRequestAgent();
  const res = await request.post('/api/v1/pets').set(authHeader(ownerToken)).send(buildPetPayload(overrides));
  return res.body.data.pet;
};

const setupBookableAppointment = async () => {
  const owner = await registerOwner();
  const pet = await createPetForOwner(owner.accessToken);
  const { vet, clinicId } = await registerApprovedClinicWithManager({
    services: [SERVICE],
    supportedSpecies: ['dog', 'cat'],
  });
  const slot = await setupWeeklyAvailabilityAndGetSlot({ vetToken: vet.accessToken, clinicId });
  return { owner, pet, vet, clinicId, slot };
};

const createAppointment = async (ownerToken, petId, { clinicId, service = SERVICE, scheduledStart }) => {
  const request = await getRequestAgent();
  return request
    .post(`/api/v1/pets/${petId}/appointments`)
    .set(authHeader(ownerToken))
    .send({ clinicId, service, scheduledStart });
};

const findSentTo = (email) => emailMockState.sentMessages.filter((m) => m.to === email.toLowerCase());

describe('Task 47 — Appointment emails', () => {
  it('sends an appointment-created email to the owner and the clinic manager with correct recipient/subject/business ID', async () => {
    const { owner, pet, clinicId, slot, vet } = await setupBookableAppointment();

    const res = await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });
    expect(res.status).toBe(201);
    const appointmentId = res.body.data.appointment.appointmentId;

    const ownerEmails = findSentTo(owner.payload.email);
    expect(ownerEmails).toHaveLength(1);
    expect(ownerEmails[0].subject).toMatch(/appointment confirmation/i);
    expect(ownerEmails[0].html).toContain(appointmentId);
    expect(ownerEmails[0].text).toContain(appointmentId);
    // No raw MongoDB ObjectId anywhere in the email body.
    expect(ownerEmails[0].html).not.toMatch(/[0-9a-f]{24}/i);

    const managerEmails = findSentTo(vet.payload.email);
    expect(managerEmails.length).toBeGreaterThanOrEqual(1);
  });

  it('sends an appointment-confirmed email to the owner only', async () => {
    const { owner, pet, clinicId, slot, vet } = await setupBookableAppointment();
    const created = await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });
    const appointmentId = created.body.data.appointment.appointmentId;
    emailMockState.sentMessages = [];

    const request = await getRequestAgent();
    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/appointments/${appointmentId}/confirm`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    const ownerEmails = findSentTo(owner.payload.email);
    expect(ownerEmails).toHaveLength(1);
    expect(ownerEmails[0].subject).toMatch(/appointment confirmed/i);
    expect(ownerEmails[0].html).toContain(appointmentId);
  });

  it('sends an appointment-rescheduled email to the owner', async () => {
    const { owner, pet, clinicId, slot } = await setupBookableAppointment();

    const created = await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });
    const appointmentId = created.body.data.appointment.appointmentId;

    const request = await getRequestAgent();
    const slotsRes = await request
      .get(`/api/v1/clinics/${clinicId}/availability`)
      .query({
        startDate: new Date().toISOString().slice(0, 10),
        endDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        service: SERVICE,
      });
    const futureSlots = (slotsRes.body?.data?.slots || []).filter(
      (s) => new Date(s.startAt).getTime() > Date.now() && s.startAt !== slot
    );
    const newSlot = futureSlots[0]?.startAt;
    expect(newSlot).toBeTruthy();

    emailMockState.sentMessages = [];

    const res = await request
      .patch(`/api/v1/appointments/${appointmentId}/reschedule`)
      .set(authHeader(owner.accessToken))
      .send({ scheduledStart: newSlot, reason: 'Schedule conflict' });

    expect(res.status).toBe(200);
    const ownerEmails = findSentTo(owner.payload.email);
    expect(ownerEmails).toHaveLength(1);
    expect(ownerEmails[0].subject).toMatch(/appointment rescheduled/i);
  });

  it('sends an appointment-cancelled email to the owner', async () => {
    const { owner, pet, clinicId, slot } = await setupBookableAppointment();
    const created = await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });
    const appointmentId = created.body.data.appointment.appointmentId;
    emailMockState.sentMessages = [];

    const request = await getRequestAgent();
    const res = await request
      .patch(`/api/v1/appointments/${appointmentId}/cancel`)
      .set(authHeader(owner.accessToken))
      .send({ cancellationReason: 'Cannot make it' });

    expect(res.status).toBe(200);
    const ownerEmails = findSentTo(owner.payload.email);
    expect(ownerEmails).toHaveLength(1);
    expect(ownerEmails[0].subject).toMatch(/appointment cancelled/i);
    expect(ownerEmails[0].html).toContain('Cannot make it');
  });

  it('sends an appointment-completed email to the owner', async () => {
    const { owner, pet, clinicId, slot, vet } = await setupBookableAppointment();
    const created = await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });
    const appointmentId = created.body.data.appointment.appointmentId;

    const request = await getRequestAgent();
    await request.patch(`/api/v1/clinics/${clinicId}/appointments/${appointmentId}/confirm`).set(authHeader(vet.accessToken));
    emailMockState.sentMessages = [];

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/appointments/${appointmentId}/complete`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    const ownerEmails = findSentTo(owner.payload.email);
    expect(ownerEmails).toHaveLength(1);
    expect(ownerEmails[0].subject).toMatch(/appointment completed/i);
  });

  it('does not send a duplicate email when confirming an already-confirmed appointment fails validation', async () => {
    const { owner, pet, clinicId, slot, vet } = await setupBookableAppointment();
    const created = await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });
    const appointmentId = created.body.data.appointment.appointmentId;

    const request = await getRequestAgent();
    await request.patch(`/api/v1/clinics/${clinicId}/appointments/${appointmentId}/confirm`).set(authHeader(vet.accessToken));
    emailMockState.sentMessages = [];

    // Confirming again is an invalid transition (400) — no new email since
    // no real status change occurs.
    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/appointments/${appointmentId}/confirm`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(400);
    expect(findSentTo(owner.payload.email)).toHaveLength(0);
  });

  it('the appointment is still confirmed even if the email service fails (SMTP failure)', async () => {
    const { owner, pet, clinicId, slot, vet } = await setupBookableAppointment();
    const created = await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });
    const appointmentId = created.body.data.appointment.appointmentId;

    emailMockState.alwaysFailWith = Object.assign(new Error('Connection refused'), { code: 'ECONNREFUSED' });

    const request = await getRequestAgent();
    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/appointments/${appointmentId}/confirm`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.appointment.status).toBe('confirmed');
  });

  it('does not send any email when EMAIL_ENABLED is false', async () => {
    const emailConfigModule = await import('../../src/config/email.js');
    const originalEnabled = emailConfigModule.emailConfig.enabled;
    emailConfigModule.emailConfig.enabled = false;

    try {
      const { owner, pet, clinicId, slot } = await setupBookableAppointment();
      const res = await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });

      expect(res.status).toBe(201);
      expect(emailMockState.sentMessages).toHaveLength(0);
    } finally {
      emailConfigModule.emailConfig.enabled = originalEnabled;
    }
  });
});

describe('Task 47 — Emergency request emails', () => {
  const setupOwnerAndEmergencyClinic = async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const { vet, clinicId } = await registerApprovedClinicWithManager({
      location: { type: 'Point', coordinates: [79.8612, 6.9271] },
      services: ['general_consultation', 'emergency_care'],
      supportedSpecies: ['dog', 'cat'],
      emergencyAvailable: true,
    });
    return { owner, pet, vet, clinicId };
  };

  const createEmergencyRequest = async (ownerToken, petId, overrides = {}) => {
    const request = await getRequestAgent();
    return request
      .post(`/api/v1/pets/${petId}/emergency-requests`)
      .set(authHeader(ownerToken))
      .send(buildEmergencyRequestPayload(overrides));
  };

  it('sends an emergency-submitted email to the owner with business ID and risk level, no clinical description', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);

    const res = await createEmergencyRequest(owner.accessToken, pet.petId, {
      description: 'Highly confidential distress details',
    });
    expect(res.status).toBe(201);
    const emergencyRequestId = res.body.data.emergencyRequest.emergencyRequestId;

    const ownerEmails = findSentTo(owner.payload.email);
    expect(ownerEmails).toHaveLength(1);
    expect(ownerEmails[0].subject).toMatch(/emergency request submitted/i);
    expect(ownerEmails[0].html).toContain(emergencyRequestId);
    expect(ownerEmails[0].html).not.toContain('Highly confidential distress details');
    expect(ownerEmails[0].text).not.toContain('Highly confidential distress details');
  });

  it('sends an emergency-accepted email to the owner', async () => {
    const { owner, pet, vet, clinicId } = await setupOwnerAndEmergencyClinic();
    const created = await createEmergencyRequest(owner.accessToken, pet.petId);
    const emergencyRequestId = created.body.data.emergencyRequest.emergencyRequestId;

    const request = await getRequestAgent();
    await request
      .post(`/api/v1/emergency-requests/${emergencyRequestId}/match`)
      .set(authHeader(owner.accessToken));
    await request
      .patch(`/api/v1/emergency-requests/${emergencyRequestId}/select-clinic`)
      .set(authHeader(owner.accessToken))
      .send({ clinicId });

    emailMockState.sentMessages = [];

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/emergency-requests/${emergencyRequestId}/accept`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    const ownerEmails = findSentTo(owner.payload.email);
    expect(ownerEmails).toHaveLength(1);
    expect(ownerEmails[0].subject).toMatch(/emergency request accepted/i);
  });

  it('sends an emergency-status email when status changes (en-route)', async () => {
    const { owner, pet, vet, clinicId } = await setupOwnerAndEmergencyClinic();
    const created = await createEmergencyRequest(owner.accessToken, pet.petId);
    const emergencyRequestId = created.body.data.emergencyRequest.emergencyRequestId;

    const request = await getRequestAgent();
    await request.post(`/api/v1/emergency-requests/${emergencyRequestId}/match`).set(authHeader(owner.accessToken));
    await request
      .patch(`/api/v1/emergency-requests/${emergencyRequestId}/select-clinic`)
      .set(authHeader(owner.accessToken))
      .send({ clinicId });
    await request
      .patch(`/api/v1/clinics/${clinicId}/emergency-requests/${emergencyRequestId}/accept`)
      .set(authHeader(vet.accessToken));

    emailMockState.sentMessages = [];

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/emergency-requests/${emergencyRequestId}/en-route`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    const ownerEmails = findSentTo(owner.payload.email);
    expect(ownerEmails).toHaveLength(1);
    expect(ownerEmails[0].subject).toMatch(/emergency request status updated/i);
  });

  it('the emergency request is still accepted even if the email service fails', async () => {
    const { owner, pet, vet, clinicId } = await setupOwnerAndEmergencyClinic();
    const created = await createEmergencyRequest(owner.accessToken, pet.petId);
    const emergencyRequestId = created.body.data.emergencyRequest.emergencyRequestId;

    const request = await getRequestAgent();
    await request.post(`/api/v1/emergency-requests/${emergencyRequestId}/match`).set(authHeader(owner.accessToken));
    await request
      .patch(`/api/v1/emergency-requests/${emergencyRequestId}/select-clinic`)
      .set(authHeader(owner.accessToken))
      .send({ clinicId });

    emailMockState.alwaysFailWith = Object.assign(new Error('Connection refused'), { code: 'ECONNREFUSED' });

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/emergency-requests/${emergencyRequestId}/accept`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.emergencyRequest.status).toBe('accepted');
  });
});

describe('Task 47 — Service booking emails', () => {
  const setupPublishedListing = async (listingOverrides = {}) => {
    const provider = await registerApprovedProvider();
    await setupFullWeekProviderAvailability(provider.accessToken);

    const request = await getRequestAgent();
    const listingRes = await request
      .post('/api/v1/provider/services')
      .set(authHeader(provider.accessToken))
      .send(buildServiceListingPayload(listingOverrides));
    const serviceListingId = listingRes.body.data.listing.serviceListingId;
    await request.patch(`/api/v1/provider/services/${serviceListingId}/publish`).set(authHeader(provider.accessToken));

    return { provider, serviceListingId };
  };

  const createBooking = async (ownerToken, petId, serviceListingId) => {
    const request = await getRequestAgent();
    return request
      .post(`/api/v1/pets/${petId}/service-bookings`)
      .set(authHeader(ownerToken))
      .send(buildServiceBookingPayload({ serviceListingId }));
  };

  it('sends a service-booking-created email to owner and provider', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const { provider, serviceListingId } = await setupPublishedListing();

    const res = await createBooking(owner.accessToken, pet.petId, serviceListingId);
    expect(res.status).toBe(201);
    const serviceBookingId = res.body.data.booking.serviceBookingId;

    const ownerEmails = findSentTo(owner.payload.email);
    expect(ownerEmails).toHaveLength(1);
    expect(ownerEmails[0].subject).toMatch(/service booking created/i);
    expect(ownerEmails[0].html).toContain(serviceBookingId);

    const providerEmails = findSentTo(provider.payload.email);
    expect(providerEmails.length).toBeGreaterThanOrEqual(1);
  });

  it('sends a service-booking-accepted email to the owner', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const { provider, serviceListingId } = await setupPublishedListing();
    const created = await createBooking(owner.accessToken, pet.petId, serviceListingId);
    const serviceBookingId = created.body.data.booking.serviceBookingId;
    emailMockState.sentMessages = [];

    const request = await getRequestAgent();
    const res = await request
      .patch(`/api/v1/provider/service-bookings/${serviceBookingId}/accept`)
      .set(authHeader(provider.accessToken));

    expect(res.status).toBe(200);
    const ownerEmails = findSentTo(owner.payload.email);
    expect(ownerEmails).toHaveLength(1);
    expect(ownerEmails[0].subject).toMatch(/service booking accepted/i);
  });

  it('sends a service-booking-rejected email to the owner', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const { provider, serviceListingId } = await setupPublishedListing();
    const created = await createBooking(owner.accessToken, pet.petId, serviceListingId);
    const serviceBookingId = created.body.data.booking.serviceBookingId;
    emailMockState.sentMessages = [];

    const request = await getRequestAgent();
    const res = await request
      .patch(`/api/v1/provider/service-bookings/${serviceBookingId}/reject`)
      .set(authHeader(provider.accessToken))
      .send({ rejectionReason: 'Fully booked' });

    expect(res.status).toBe(200);
    const ownerEmails = findSentTo(owner.payload.email);
    expect(ownerEmails).toHaveLength(1);
    expect(ownerEmails[0].subject).toMatch(/service booking rejected/i);
  });

  it('sends a service-booking-cancelled email to the provider when the owner cancels', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const { provider, serviceListingId } = await setupPublishedListing();
    const created = await createBooking(owner.accessToken, pet.petId, serviceListingId);
    const serviceBookingId = created.body.data.booking.serviceBookingId;
    emailMockState.sentMessages = [];

    const request = await getRequestAgent();
    const res = await request
      .patch(`/api/v1/service-bookings/${serviceBookingId}/cancel`)
      .set(authHeader(owner.accessToken))
      .send({ cancellationReason: 'Change of plans' });

    expect(res.status).toBe(200);
    const providerEmails = findSentTo(provider.payload.email);
    expect(providerEmails).toHaveLength(1);
    expect(providerEmails[0].subject).toMatch(/service booking cancelled/i);
  });

  it('the booking is still accepted even if the email service fails', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const { provider, serviceListingId } = await setupPublishedListing();
    const created = await createBooking(owner.accessToken, pet.petId, serviceListingId);
    const serviceBookingId = created.body.data.booking.serviceBookingId;

    emailMockState.alwaysFailWith = Object.assign(new Error('Connection refused'), { code: 'ECONNREFUSED' });

    const request = await getRequestAgent();
    const res = await request
      .patch(`/api/v1/provider/service-bookings/${serviceBookingId}/accept`)
      .set(authHeader(provider.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.booking.status).toBe('accepted');
  });
});

describe('Task 47 — Verification emails', () => {
  it('sends a verification-submitted email to the veterinarian', async () => {
    const request = await getRequestAgent();
    const { accessToken: adminToken } = await registerAdminDirectly();

    const payload = buildVeterinarianPayload();
    const regRes = await request.post('/api/v1/auth/register').send(payload);
    const vetAccessToken = regRes.body.data.accessToken;

    await request
      .patch('/api/v1/veterinarians/me')
      .set(authHeader(vetAccessToken))
      .send(buildVeterinarianProfilePayload());

    emailMockState.sentMessages = [];

    const submitRes = await request.post('/api/v1/veterinarians/me/submit').set(authHeader(vetAccessToken));
    expect(submitRes.status).toBe(200);

    const vetEmails = findSentTo(payload.email);
    expect(vetEmails).toHaveLength(1);
    expect(vetEmails[0].subject).toMatch(/verification submitted/i);

    void adminToken;
  });

  it('sends a verification-approved email to the veterinarian', async () => {
    const request = await getRequestAgent();
    const { accessToken: adminToken } = await registerAdminDirectly();

    const payload = buildVeterinarianPayload();
    const regRes = await request.post('/api/v1/auth/register').send(payload);
    const vetAccessToken = regRes.body.data.accessToken;

    await request
      .patch('/api/v1/veterinarians/me')
      .set(authHeader(vetAccessToken))
      .send(buildVeterinarianProfilePayload());
    await request.post('/api/v1/veterinarians/me/submit').set(authHeader(vetAccessToken));

    const meRes = await request.get('/api/v1/veterinarians/me').set(authHeader(vetAccessToken));
    const veterinarianId = meRes.body.data.veterinarian.veterinarianId;

    emailMockState.sentMessages = [];

    const approveRes = await request
      .patch(`/api/v1/admin/verifications/veterinarians/${veterinarianId}/approve`)
      .set(authHeader(adminToken));

    expect(approveRes.status).toBe(200);
    const vetEmails = findSentTo(payload.email);
    expect(vetEmails).toHaveLength(1);
    expect(vetEmails[0].subject).toMatch(/verification approved/i);
    expect(vetEmails[0].html).toContain(veterinarianId);
  });

  it('sends a verification-rejected email to the veterinarian with the reason, and never exposes document links', async () => {
    const request = await getRequestAgent();
    const { accessToken: adminToken } = await registerAdminDirectly();

    const payload = buildVeterinarianPayload();
    const regRes = await request.post('/api/v1/auth/register').send(payload);
    const vetAccessToken = regRes.body.data.accessToken;

    await request
      .patch('/api/v1/veterinarians/me')
      .set(authHeader(vetAccessToken))
      .send(buildVeterinarianProfilePayload());
    await request.post('/api/v1/veterinarians/me/submit').set(authHeader(vetAccessToken));

    const meRes = await request.get('/api/v1/veterinarians/me').set(authHeader(vetAccessToken));
    const veterinarianId = meRes.body.data.veterinarian.veterinarianId;

    emailMockState.sentMessages = [];

    const rejectRes = await request
      .patch(`/api/v1/admin/verifications/veterinarians/${veterinarianId}/reject`)
      .set(authHeader(adminToken))
      .send({ rejectionReason: 'Registration number could not be verified' });

    expect(rejectRes.status).toBe(200);
    const vetEmails = findSentTo(payload.email);
    expect(vetEmails).toHaveLength(1);
    expect(vetEmails[0].subject).toMatch(/verification rejected/i);
    expect(vetEmails[0].html).toContain('Registration number could not be verified');
    expect(vetEmails[0].html).not.toMatch(/cloudinary|\/documents\//i);
  });

  it('sends a verification-approved email to the provider', async () => {
    const request = await getRequestAgent();
    const { accessToken: adminToken } = await registerAdminDirectly();

    const payload = buildProviderPayload();
    const regRes = await request.post('/api/v1/auth/register').send(payload);
    const providerAccessToken = regRes.body.data.accessToken;

    await request
      .patch('/api/v1/providers/me')
      .set(authHeader(providerAccessToken))
      .send({ businessName: 'Test Grooming Co', providerType: 'grooming', phone: '0770000000' });
    await request.post('/api/v1/providers/me/submit').set(authHeader(providerAccessToken));

    const meRes = await request.get('/api/v1/providers/me').set(authHeader(providerAccessToken));
    const providerId = meRes.body.data.provider.providerId;

    emailMockState.sentMessages = [];

    const approveRes = await request
      .patch(`/api/v1/admin/verifications/providers/${providerId}/approve`)
      .set(authHeader(adminToken));

    expect(approveRes.status).toBe(200);
    const providerEmails = findSentTo(payload.email);
    expect(providerEmails).toHaveLength(1);
    expect(providerEmails[0].subject).toMatch(/verification approved/i);
  });

  it('sends a verification-rejected email to the provider', async () => {
    const request = await getRequestAgent();
    const { accessToken: adminToken } = await registerAdminDirectly();

    const payload = buildProviderPayload();
    const regRes = await request.post('/api/v1/auth/register').send(payload);
    const providerAccessToken = regRes.body.data.accessToken;

    await request
      .patch('/api/v1/providers/me')
      .set(authHeader(providerAccessToken))
      .send({ businessName: 'Test Grooming Co', providerType: 'grooming', phone: '0770000000' });
    await request.post('/api/v1/providers/me/submit').set(authHeader(providerAccessToken));

    const meRes = await request.get('/api/v1/providers/me').set(authHeader(providerAccessToken));
    const providerId = meRes.body.data.provider.providerId;

    emailMockState.sentMessages = [];

    const rejectRes = await request
      .patch(`/api/v1/admin/verifications/providers/${providerId}/reject`)
      .set(authHeader(adminToken))
      .send({ rejectionReason: 'Business documents incomplete' });

    expect(rejectRes.status).toBe(200);
    const providerEmails = findSentTo(payload.email);
    expect(providerEmails).toHaveLength(1);
    expect(providerEmails[0].subject).toMatch(/verification rejected/i);
  });

  it('the verification decision still succeeds even if the email service fails', async () => {
    const request = await getRequestAgent();
    const { accessToken: adminToken } = await registerAdminDirectly();

    const payload = buildVeterinarianPayload();
    const regRes = await request.post('/api/v1/auth/register').send(payload);
    const vetAccessToken = regRes.body.data.accessToken;

    await request
      .patch('/api/v1/veterinarians/me')
      .set(authHeader(vetAccessToken))
      .send(buildVeterinarianProfilePayload());
    await request.post('/api/v1/veterinarians/me/submit').set(authHeader(vetAccessToken));

    const meRes = await request.get('/api/v1/veterinarians/me').set(authHeader(vetAccessToken));
    const veterinarianId = meRes.body.data.veterinarian.veterinarianId;

    emailMockState.alwaysFailWith = Object.assign(new Error('Connection refused'), { code: 'ECONNREFUSED' });

    const approveRes = await request
      .patch(`/api/v1/admin/verifications/veterinarians/${veterinarianId}/approve`)
      .set(authHeader(adminToken));

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.veterinarian.verificationStatus).toBe('approved');
  });

  it('never logs SMTP credentials or the raw email body when a verification email fails', async () => {
    const request = await getRequestAgent();
    const { accessToken: adminToken } = await registerAdminDirectly();

    const payload = buildVeterinarianPayload();
    const regRes = await request.post('/api/v1/auth/register').send(payload);
    const vetAccessToken = regRes.body.data.accessToken;

    await request
      .patch('/api/v1/veterinarians/me')
      .set(authHeader(vetAccessToken))
      .send(buildVeterinarianProfilePayload());
    await request.post('/api/v1/veterinarians/me/submit').set(authHeader(vetAccessToken));

    const meRes = await request.get('/api/v1/veterinarians/me').set(authHeader(vetAccessToken));
    const veterinarianId = meRes.body.data.veterinarian.veterinarianId;

    emailMockState.alwaysFailWith = Object.assign(new Error('535 Authentication failed for user secret-smtp-user'), {
      code: 'ECONNREFUSED',
    });

    const logSpy = [];
    const originalWrite = process.stdout.write.bind(process.stdout);
    process.stdout.write = (chunk, ...args) => {
      logSpy.push(String(chunk));
      return originalWrite(chunk, ...args);
    };

    try {
      await request
        .patch(`/api/v1/admin/verifications/veterinarians/${veterinarianId}/approve`)
        .set(authHeader(adminToken));
    } finally {
      process.stdout.write = originalWrite;
    }

    const combined = logSpy.join('\n');
    expect(combined).not.toContain('secret-smtp-user');
  });
});
