import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import {
  registerOwner,
  registerApprovedClinicWithManager,
  setupWeeklyAvailabilityAndGetSlot,
} from '../helpers/authTestHelper.js';
import { buildPetPayload } from '../helpers/factoryHelper.js';

const createPetForOwner = async (ownerToken, overrides = {}) => {
  const request = await getRequestAgent();
  const res = await request.post('/api/v1/pets').set(authHeader(ownerToken)).send(buildPetPayload(overrides));
  return res.body.data.pet;
};

const SERVICE = 'general_consultation';

/** Owner + pet + an approved clinic with a bookable weekly slot. */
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

describe('Appointments - Owner Booking', () => {
  it('books an appointment in an available slot', async () => {
    const { owner, pet, clinicId, slot } = await setupBookableAppointment();

    const res = await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });

    expect(res.status).toBe(201);
    expect(res.body.data.appointment.appointmentId).toMatch(/^APT-\d{6}$/);
    expect(res.body.data.appointment.status).toBe('requested');
  });

  it('rejects booking with an invalid clinicId format', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);

    const res = await createAppointment(owner.accessToken, pet.petId, {
      clinicId: 'not-a-clinic-id',
      scheduledStart: new Date(Date.now() + 86400000).toISOString(),
    });

    expect(res.status).toBe(400);
  });

  it('rejects booking with a scheduledStart in the past', async () => {
    const { owner, pet, clinicId } = await setupBookableAppointment();

    const res = await createAppointment(owner.accessToken, pet.petId, {
      clinicId,
      scheduledStart: new Date(Date.now() - 86400000).toISOString(),
    });

    expect(res.status).toBe(400);
  });

  it('rejects booking a service the clinic does not support', async () => {
    const { owner, pet, clinicId, slot } = await setupBookableAppointment();

    const res = await createAppointment(owner.accessToken, pet.petId, {
      clinicId,
      service: 'surgery',
      scheduledStart: slot,
    });

    expect(res.status).toBe(400);
  });

  it('rejects booking a time slot that is not available', async () => {
    const { owner, pet, clinicId } = await setupBookableAppointment();
    const farFutureUnavailable = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000 + 12345).toISOString();

    const res = await createAppointment(owner.accessToken, pet.petId, {
      clinicId,
      scheduledStart: farFutureUnavailable,
    });

    expect(res.status).toBe(400);
  });

  it('rejects double-booking the same slot once it is taken', async () => {
    // Once booked, the slot is excluded from generateAvailableSlots (it is
    // isSlotBlocking), so a second attempt at the same scheduledStart fails
    // the "is this an available slot" check (400) rather than reaching the
    // bookingKey uniqueness check (409) - the 409 path is a same-instant
    // race-condition guard, not what a sequential re-request hits.
    const { owner, pet, clinicId, slot } = await setupBookableAppointment();

    const first = await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });
    expect(first.status).toBe(201);

    const owner2 = await registerOwner();
    const pet2 = await createPetForOwner(owner2.accessToken);
    const second = await createAppointment(owner2.accessToken, pet2.petId, { clinicId, scheduledStart: slot });

    expect(second.status).toBe(400);
  });

  it('returns 401 without authentication', async () => {
    const { pet, clinicId, slot } = await setupBookableAppointment();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/appointments`)
      .send({ clinicId, service: SERVICE, scheduledStart: slot });

    expect(res.status).toBe(401);
  });

  it('lists only the requesting owner\'s appointments', async () => {
    const { owner, pet, clinicId, slot } = await setupBookableAppointment();
    await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });

    const otherOwner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/appointments').set(authHeader(otherOwner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.appointments).toHaveLength(0);
  });

  it('returns 404 (not 403) when an owner requests another owner\'s appointment', async () => {
    const { owner, pet, clinicId, slot } = await setupBookableAppointment();
    const createRes = await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });
    const appointmentId = createRes.body.data.appointment.appointmentId;

    const otherOwner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.get(`/api/v1/appointments/${appointmentId}`).set(authHeader(otherOwner.accessToken));

    expect(res.status).toBe(404);
  });

  it('cancels a requested appointment with a reason', async () => {
    const { owner, pet, clinicId, slot } = await setupBookableAppointment();
    const createRes = await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });
    const appointmentId = createRes.body.data.appointment.appointmentId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/appointments/${appointmentId}/cancel`)
      .set(authHeader(owner.accessToken))
      .send({ cancellationReason: 'Change of plans' });

    expect(res.status).toBe(200);
    expect(res.body.data.appointment.status).toBe('cancelled_by_owner');
  });

  it('rejects cancelling without a cancellationReason', async () => {
    const { owner, pet, clinicId, slot } = await setupBookableAppointment();
    const createRes = await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });
    const appointmentId = createRes.body.data.appointment.appointmentId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/appointments/${appointmentId}/cancel`)
      .set(authHeader(owner.accessToken))
      .send({});

    expect(res.status).toBe(400);
  });

  it('rejects cancelling an already-cancelled appointment (invalid transition)', async () => {
    const { owner, pet, clinicId, slot } = await setupBookableAppointment();
    const createRes = await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });
    const appointmentId = createRes.body.data.appointment.appointmentId;
    const request = await getRequestAgent();

    await request
      .patch(`/api/v1/appointments/${appointmentId}/cancel`)
      .set(authHeader(owner.accessToken))
      .send({ cancellationReason: 'First cancel' });

    const res = await request
      .patch(`/api/v1/appointments/${appointmentId}/cancel`)
      .set(authHeader(owner.accessToken))
      .send({ cancellationReason: 'Second cancel' });

    expect(res.status).toBe(400);
  });
});

describe('Appointments - Clinic Side', () => {
  it('lists appointments for the clinic', async () => {
    const { owner, pet, vet, clinicId, slot } = await setupBookableAppointment();
    const createRes = await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });
    const request = await getRequestAgent();

    const res = await request.get(`/api/v1/clinics/${clinicId}/appointments`).set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.appointments.map((a) => a.appointmentId)).toContain(
      createRes.body.data.appointment.appointmentId
    );
  });

  it('confirms a requested appointment', async () => {
    const { owner, pet, vet, clinicId, slot } = await setupBookableAppointment();
    const createRes = await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });
    const appointmentId = createRes.body.data.appointment.appointmentId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/appointments/${appointmentId}/confirm`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.appointment.status).toBe('confirmed');
  });

  it('rejects a requested appointment with a reason', async () => {
    const { owner, pet, vet, clinicId, slot } = await setupBookableAppointment();
    const createRes = await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });
    const appointmentId = createRes.body.data.appointment.appointmentId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/appointments/${appointmentId}/reject`)
      .set(authHeader(vet.accessToken))
      .send({ rejectionReason: 'No capacity' });

    expect(res.status).toBe(200);
    expect(res.body.data.appointment.status).toBe('rejected');
  });

  it('rejects a confirm attempt on an already-rejected appointment (invalid transition)', async () => {
    const { owner, pet, vet, clinicId, slot } = await setupBookableAppointment();
    const createRes = await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });
    const appointmentId = createRes.body.data.appointment.appointmentId;
    const request = await getRequestAgent();

    await request
      .patch(`/api/v1/clinics/${clinicId}/appointments/${appointmentId}/reject`)
      .set(authHeader(vet.accessToken))
      .send({ rejectionReason: 'No capacity' });

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/appointments/${appointmentId}/confirm`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(400);
  });

  it('completes a confirmed, past-due appointment', async () => {
    const { owner, pet, vet, clinicId, slot } = await setupBookableAppointment();
    const createRes = await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });
    const appointmentId = createRes.body.data.appointment.appointmentId;
    const request = await getRequestAgent();

    await request
      .patch(`/api/v1/clinics/${clinicId}/appointments/${appointmentId}/confirm`)
      .set(authHeader(vet.accessToken));

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/appointments/${appointmentId}/complete`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.appointment.status).toBe('completed');
  });

  it('returns 403 when a non-staff veterinarian attempts to access clinic appointments', async () => {
    const { clinicId } = await setupBookableAppointment();
    const { registerApprovedVeterinarian } = await import('../helpers/authTestHelper.js');
    const outsiderVet = await registerApprovedVeterinarian();
    const request = await getRequestAgent();

    const res = await request.get(`/api/v1/clinics/${clinicId}/appointments`).set(authHeader(outsiderVet.accessToken));

    expect(res.status).toBe(403);
  });

  it('returns 404 when a different clinic requests an appointment scoped to another clinic', async () => {
    const { owner, pet, clinicId, slot } = await setupBookableAppointment();
    const createRes = await createAppointment(owner.accessToken, pet.petId, { clinicId, scheduledStart: slot });
    const appointmentId = createRes.body.data.appointment.appointmentId;

    const { vet: otherVet, clinicId: otherClinicId } = await registerApprovedClinicWithManager({
      services: [SERVICE],
      supportedSpecies: ['dog', 'cat'],
    });
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/clinics/${otherClinicId}/appointments/${appointmentId}`)
      .set(authHeader(otherVet.accessToken));

    expect(res.status).toBe(404);
  });

  it('returns 401 without authentication for clinic appointment listing', async () => {
    const { clinicId } = await setupBookableAppointment();
    const request = await getRequestAgent();

    const res = await request.get(`/api/v1/clinics/${clinicId}/appointments`);

    expect(res.status).toBe(401);
  });
});
