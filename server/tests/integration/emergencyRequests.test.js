import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerOwner, registerApprovedClinicWithManager } from '../helpers/authTestHelper.js';
import { buildPetPayload, buildEmergencyRequestPayload } from '../helpers/factoryHelper.js';

const createPetForOwner = async (ownerToken, overrides = {}) => {
  const request = await getRequestAgent();
  const res = await request.post('/api/v1/pets').set(authHeader(ownerToken)).send(buildPetPayload(overrides));
  return res.body.data.pet;
};

const createEmergencyRequest = async (ownerToken, petId, overrides = {}) => {
  const request = await getRequestAgent();
  return request
    .post(`/api/v1/pets/${petId}/emergency-requests`)
    .set(authHeader(ownerToken))
    .send(buildEmergencyRequestPayload(overrides));
};

/** Sets up an owner with a pet, and an approved emergency-capable clinic. */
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

describe('Emergency Requests - Owner Flow', () => {
  it('creates an emergency request for a pet', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);

    const res = await createEmergencyRequest(owner.accessToken, pet.petId);

    expect(res.status).toBe(201);
    expect(res.body.data.emergencyRequest.emergencyRequestId).toMatch(/^EMR-\d{6}$/);
    expect(res.body.data.emergencyRequest.status).toBe('pending');
  });

  it('rejects creation with an invalid latitude', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);

    const res = await createEmergencyRequest(owner.accessToken, pet.petId, { latitude: 999 });

    expect(res.status).toBe(400);
  });

  it('rejects creation with a missing ownerReportedUrgency', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);

    const res = await createEmergencyRequest(owner.accessToken, pet.petId, { ownerReportedUrgency: undefined });

    expect(res.status).toBe(400);
  });

  it('returns 401 without authentication', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/emergency-requests`)
      .send(buildEmergencyRequestPayload());

    expect(res.status).toBe(401);
  });

  it('lists only the requesting owner\'s emergency requests', async () => {
    const owner1 = await registerOwner();
    const owner2 = await registerOwner();
    const pet1 = await createPetForOwner(owner1.accessToken);
    const pet2 = await createPetForOwner(owner2.accessToken);
    await createEmergencyRequest(owner1.accessToken, pet1.petId);
    await createEmergencyRequest(owner2.accessToken, pet2.petId);
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/emergency-requests').set(authHeader(owner1.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.emergencyRequests).toHaveLength(1);
  });

  it('returns 404 (not 403) when an owner requests another owner\'s emergency request', async () => {
    const owner1 = await registerOwner();
    const owner2 = await registerOwner();
    const pet1 = await createPetForOwner(owner1.accessToken);
    const createRes = await createEmergencyRequest(owner1.accessToken, pet1.petId);
    const emergencyRequestId = createRes.body.data.emergencyRequest.emergencyRequestId;
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/emergency-requests/${emergencyRequestId}`)
      .set(authHeader(owner2.accessToken));

    expect(res.status).toBe(404);
  });

  it('runs clinic matching and transitions status to matched', async () => {
    const { owner, pet } = await setupOwnerAndEmergencyClinic();
    const createRes = await createEmergencyRequest(owner.accessToken, pet.petId);
    const emergencyRequestId = createRes.body.data.emergencyRequest.emergencyRequestId;
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/emergency-requests/${emergencyRequestId}/match`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.matches.length).toBeGreaterThan(0);
    expect(res.body.data.disclaimer).toBeTypeOf('string');
  });

  it('selects a matched clinic, transitioning to clinic_selected', async () => {
    const { owner, pet, clinicId } = await setupOwnerAndEmergencyClinic();
    const createRes = await createEmergencyRequest(owner.accessToken, pet.petId);
    const emergencyRequestId = createRes.body.data.emergencyRequest.emergencyRequestId;
    const request = await getRequestAgent();

    await request.post(`/api/v1/emergency-requests/${emergencyRequestId}/match`).set(authHeader(owner.accessToken));

    const res = await request
      .patch(`/api/v1/emergency-requests/${emergencyRequestId}/select-clinic`)
      .set(authHeader(owner.accessToken))
      .send({ clinicId });

    expect(res.status).toBe(200);
    expect(res.body.data.emergencyRequest.status).toBe('clinic_selected');
  });

  it('rejects selecting a clinic that was not part of the matches', async () => {
    const { owner, pet } = await setupOwnerAndEmergencyClinic();
    const createRes = await createEmergencyRequest(owner.accessToken, pet.petId);
    const emergencyRequestId = createRes.body.data.emergencyRequest.emergencyRequestId;
    const request = await getRequestAgent();

    await request.post(`/api/v1/emergency-requests/${emergencyRequestId}/match`).set(authHeader(owner.accessToken));

    const res = await request
      .patch(`/api/v1/emergency-requests/${emergencyRequestId}/select-clinic`)
      .set(authHeader(owner.accessToken))
      .send({ clinicId: 'CLI-999999' });

    expect(res.status).toBe(400);
  });

  it('rejects selecting a clinic before matching has run (invalid transition)', async () => {
    const { owner, pet, clinicId } = await setupOwnerAndEmergencyClinic();
    const createRes = await createEmergencyRequest(owner.accessToken, pet.petId);
    const emergencyRequestId = createRes.body.data.emergencyRequest.emergencyRequestId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/emergency-requests/${emergencyRequestId}/select-clinic`)
      .set(authHeader(owner.accessToken))
      .send({ clinicId });

    expect(res.status).toBe(400);
  });

  it('cancels a pending emergency request when a cancellationReason is supplied', async () => {
    // The route-level validator (validateCancelInput) requires a
    // cancellationReason on every cancel request, even though the service
    // layer only strictly requires one once a clinic has been selected.
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const createRes = await createEmergencyRequest(owner.accessToken, pet.petId);
    const emergencyRequestId = createRes.body.data.emergencyRequest.emergencyRequestId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/emergency-requests/${emergencyRequestId}/cancel`)
      .set(authHeader(owner.accessToken))
      .send({ cancellationReason: 'No longer needed' });

    expect(res.status).toBe(200);
    expect(res.body.data.emergencyRequest.status).toBe('cancelled');
  });

  it('rejects cancelling without a cancellationReason at the route validation layer', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const createRes = await createEmergencyRequest(owner.accessToken, pet.petId);
    const emergencyRequestId = createRes.body.data.emergencyRequest.emergencyRequestId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/emergency-requests/${emergencyRequestId}/cancel`)
      .set(authHeader(owner.accessToken))
      .send({});

    expect(res.status).toBe(400);
  });

  it('rejects cancelling an already-completed/cancelled emergency request', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const createRes = await createEmergencyRequest(owner.accessToken, pet.petId);
    const emergencyRequestId = createRes.body.data.emergencyRequest.emergencyRequestId;
    const request = await getRequestAgent();

    await request
      .patch(`/api/v1/emergency-requests/${emergencyRequestId}/cancel`)
      .set(authHeader(owner.accessToken))
      .send({ cancellationReason: 'No longer needed' });

    const res = await request
      .patch(`/api/v1/emergency-requests/${emergencyRequestId}/cancel`)
      .set(authHeader(owner.accessToken))
      .send({ cancellationReason: 'Trying again' });

    expect(res.status).toBe(400);
  });
});

describe('Emergency Requests - Clinic Side Flow', () => {
  const advanceToClinicSelected = async () => {
    const { owner, pet, vet, clinicId } = await setupOwnerAndEmergencyClinic();
    const createRes = await createEmergencyRequest(owner.accessToken, pet.petId);
    const emergencyRequestId = createRes.body.data.emergencyRequest.emergencyRequestId;
    const request = await getRequestAgent();

    await request.post(`/api/v1/emergency-requests/${emergencyRequestId}/match`).set(authHeader(owner.accessToken));
    await request
      .patch(`/api/v1/emergency-requests/${emergencyRequestId}/select-clinic`)
      .set(authHeader(owner.accessToken))
      .send({ clinicId });

    return { owner, vet, clinicId, emergencyRequestId };
  };

  it('lists emergency requests selected for the clinic', async () => {
    const { vet, clinicId, emergencyRequestId } = await advanceToClinicSelected();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/clinics/${clinicId}/emergency-requests`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.emergencyRequests.map((r) => r.emergencyRequestId)).toContain(emergencyRequestId);
  });

  it('accepts a clinic-selected emergency request', async () => {
    const { vet, clinicId, emergencyRequestId } = await advanceToClinicSelected();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/emergency-requests/${emergencyRequestId}/accept`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.emergencyRequest.status).toBe('accepted');
    expect(res.body.data.emergencyRequest.acceptedAt).toBeTypeOf('string');
  });

  it('progresses an accepted request through en-route, arrived, and completed', async () => {
    const { vet, clinicId, emergencyRequestId } = await advanceToClinicSelected();
    const request = await getRequestAgent();

    await request
      .patch(`/api/v1/clinics/${clinicId}/emergency-requests/${emergencyRequestId}/accept`)
      .set(authHeader(vet.accessToken));

    const enRouteRes = await request
      .patch(`/api/v1/clinics/${clinicId}/emergency-requests/${emergencyRequestId}/en-route`)
      .set(authHeader(vet.accessToken));
    expect(enRouteRes.status).toBe(200);
    expect(enRouteRes.body.data.emergencyRequest.status).toBe('en_route');

    const arrivedRes = await request
      .patch(`/api/v1/clinics/${clinicId}/emergency-requests/${emergencyRequestId}/arrived`)
      .set(authHeader(vet.accessToken));
    expect(arrivedRes.status).toBe(200);
    expect(arrivedRes.body.data.emergencyRequest.status).toBe('arrived');

    const completeRes = await request
      .patch(`/api/v1/clinics/${clinicId}/emergency-requests/${emergencyRequestId}/complete`)
      .set(authHeader(vet.accessToken));
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.emergencyRequest.status).toBe('completed');
    expect(completeRes.body.data.emergencyRequest.completedAt).toBeTypeOf('string');
  });

  it('rejects an invalid transition (completing a request that was never accepted)', async () => {
    const { vet, clinicId, emergencyRequestId } = await advanceToClinicSelected();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/emergency-requests/${emergencyRequestId}/complete`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(400);
  });

  it('rejects a clinic-selected emergency request', async () => {
    const { vet, clinicId, emergencyRequestId } = await advanceToClinicSelected();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/emergency-requests/${emergencyRequestId}/reject`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.emergencyRequest.status).toBe('rejected');
  });

  it('returns 404 when a different clinic tries to access a request selected for another clinic', async () => {
    const { emergencyRequestId } = await advanceToClinicSelected();
    const { vet: otherVet, clinicId: otherClinicId } = await registerApprovedClinicWithManager({
      location: { type: 'Point', coordinates: [79.9, 7.0] },
      services: ['general_consultation', 'emergency_care'],
      supportedSpecies: ['dog', 'cat'],
      emergencyAvailable: true,
    });
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/clinics/${otherClinicId}/emergency-requests/${emergencyRequestId}`)
      .set(authHeader(otherVet.accessToken));

    expect(res.status).toBe(404);
  });

  it('returns 403 when a non-staff veterinarian attempts to access clinic emergency requests', async () => {
    const { clinicId } = await advanceToClinicSelected();
    const { registerApprovedVeterinarian } = await import('../helpers/authTestHelper.js');
    const outsiderVet = await registerApprovedVeterinarian();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/clinics/${clinicId}/emergency-requests`)
      .set(authHeader(outsiderVet.accessToken));

    expect(res.status).toBe(403);
  });
});
