import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import {
  registerOwner,
  registerApprovedVeterinarian,
  grantVeterinarianAccessToPet,
} from '../helpers/authTestHelper.js';
import { buildPetPayload, buildPrescriptionPayload } from '../helpers/factoryHelper.js';

const createPetForOwner = async (ownerToken, overrides = {}) => {
  const request = await getRequestAgent();
  const res = await request.post('/api/v1/pets').set(authHeader(ownerToken)).send(buildPetPayload(overrides));
  return res.body.data.pet;
};

const setupPetWithVetAccess = async () => {
  const owner = await registerOwner();
  const vet = await registerApprovedVeterinarian();
  const pet = await createPetForOwner(owner.accessToken);

  await grantVeterinarianAccessToPet({
    ownerToken: owner.accessToken,
    petId: pet.petId,
    veterinarianId: vet.veterinarianId,
  });

  return { owner, vet, pet };
};

const createPrescription = async (vetToken, petId, overrides = {}) => {
  const request = await getRequestAgent();
  return request
    .post(`/api/v1/pets/${petId}/prescriptions`)
    .set(authHeader(vetToken))
    .send(buildPrescriptionPayload(overrides));
};

describe('Prescriptions', () => {
  it('creates a draft prescription with a business ID, snapshots, and a conflict check', async () => {
    const { vet, pet } = await setupPetWithVetAccess();

    const res = await createPrescription(vet.accessToken, pet.petId);

    expect(res.status).toBe(201);
    expect(res.body.data.prescription.prescriptionId).toMatch(/^RX-\d{6}$/);
    expect(res.body.data.prescription.status).toBe('draft');
    expect(res.body.data.prescription.petSnapshot.petId).toBe(pet.petId);
    expect(res.body.data.prescription.conflictCheck.checkedAt).toBeTypeOf('string');
    expect(res.body.data.alerts).toBeInstanceOf(Array);
  });

  it('rejects creation without an active access grant', async () => {
    const owner = await registerOwner();
    const vet = await registerApprovedVeterinarian();
    const pet = await createPetForOwner(owner.accessToken);

    const res = await createPrescription(vet.accessToken, pet.petId);

    expect(res.status).toBe(403);
  });

  it('rejects creation with an empty items array', async () => {
    const { vet, pet } = await setupPetWithVetAccess();

    const res = await createPrescription(vet.accessToken, pet.petId, { items: [] });

    expect(res.status).toBe(400);
  });

  it('rejects creation with duplicate medication names in the same request', async () => {
    const { vet, pet } = await setupPetWithVetAccess();

    const res = await createPrescription(vet.accessToken, pet.petId, {
      items: [
        { medicationName: 'Amoxicillin', doseText: '10mg' },
        { medicationName: 'amoxicillin', doseText: '20mg' },
      ],
    });

    expect(res.status).toBe(400);
  });

  it('rejects creation with endDate before startDate', async () => {
    const { vet, pet } = await setupPetWithVetAccess();

    const res = await createPrescription(vet.accessToken, pet.petId, {
      startDate: '2026-02-10',
      endDate: '2026-02-01',
    });

    expect(res.status).toBe(400);
  });

  it('returns 401 without authentication', async () => {
    const { pet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/prescriptions`)
      .send(buildPrescriptionPayload());

    expect(res.status).toBe(401);
  });

  it('returns 403 when an owner attempts to create a prescription', async () => {
    const { owner, pet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/prescriptions`)
      .set(authHeader(owner.accessToken))
      .send(buildPrescriptionPayload());

    expect(res.status).toBe(403);
  });

  it('lists prescriptions for a pet visible to the owner', async () => {
    const { owner, vet, pet } = await setupPetWithVetAccess();
    await createPrescription(vet.accessToken, pet.petId);
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/pets/${pet.petId}/prescriptions`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.prescriptions).toHaveLength(1);
  });

  it('returns 404 (not 403) when another owner requests a pet they do not own', async () => {
    const { pet } = await setupPetWithVetAccess();
    const otherOwner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/pets/${pet.petId}/prescriptions`)
      .set(authHeader(otherOwner.accessToken));

    expect(res.status).toBe(404);
  });

  it('gets a prescription by prescriptionId', async () => {
    const { owner, vet, pet } = await setupPetWithVetAccess();
    const createRes = await createPrescription(vet.accessToken, pet.petId);
    const prescriptionId = createRes.body.data.prescription.prescriptionId;
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/prescriptions/${prescriptionId}`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.prescription.prescriptionId).toBe(prescriptionId);
  });

  it('returns 404 for a nonexistent prescriptionId', async () => {
    const { owner } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/prescriptions/RX-999999')
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(404);
  });

  it('updates a draft prescription for its creating veterinarian', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const createRes = await createPrescription(vet.accessToken, pet.petId);
    const prescriptionId = createRes.body.data.prescription.prescriptionId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/prescriptions/${prescriptionId}`)
      .set(authHeader(vet.accessToken))
      .send({ veterinarianNotes: 'Updated notes' });

    expect(res.status).toBe(200);
    expect(res.body.data.prescription.veterinarianNotes).toBe('Updated notes');
  });

  it('rejects updates attempting to modify protected fields', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const createRes = await createPrescription(vet.accessToken, pet.petId);
    const prescriptionId = createRes.body.data.prescription.prescriptionId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/prescriptions/${prescriptionId}`)
      .set(authHeader(vet.accessToken))
      .send({ status: 'signed' });

    expect(res.status).toBe(403);
  });

  it('rejects updates by a veterinarian who did not create the prescription', async () => {
    const { owner, vet, pet } = await setupPetWithVetAccess();
    const createRes = await createPrescription(vet.accessToken, pet.petId);
    const prescriptionId = createRes.body.data.prescription.prescriptionId;

    const otherVet = await registerApprovedVeterinarian();
    await grantVeterinarianAccessToPet({
      ownerToken: owner.accessToken,
      petId: pet.petId,
      veterinarianId: otherVet.veterinarianId,
    });
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/prescriptions/${prescriptionId}`)
      .set(authHeader(otherVet.accessToken))
      .send({ veterinarianNotes: 'Hijack' });

    expect(res.status).toBe(403);
  });

  it('re-runs the conflict check for a prescription', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const createRes = await createPrescription(vet.accessToken, pet.petId);
    const prescriptionId = createRes.body.data.prescription.prescriptionId;
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/prescriptions/${prescriptionId}/recheck-conflicts`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.prescription.conflictCheck.checkedAt).toBeTypeOf('string');
  });

  it('signs a draft prescription with at least one item', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const createRes = await createPrescription(vet.accessToken, pet.petId);
    const prescriptionId = createRes.body.data.prescription.prescriptionId;
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/prescriptions/${prescriptionId}/sign`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.prescription.status).toBe('signed');
    expect(res.body.data.prescription.contentHash).toBeTypeOf('string');
  });

  it('rejects signing an already-signed prescription', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const createRes = await createPrescription(vet.accessToken, pet.petId);
    const prescriptionId = createRes.body.data.prescription.prescriptionId;
    const request = await getRequestAgent();

    await request.post(`/api/v1/prescriptions/${prescriptionId}/sign`).set(authHeader(vet.accessToken));
    const res = await request
      .post(`/api/v1/prescriptions/${prescriptionId}/sign`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(403);
  });

  it('rejects updating a prescription after it has been signed', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const createRes = await createPrescription(vet.accessToken, pet.petId);
    const prescriptionId = createRes.body.data.prescription.prescriptionId;
    const request = await getRequestAgent();

    await request.post(`/api/v1/prescriptions/${prescriptionId}/sign`).set(authHeader(vet.accessToken));
    const res = await request
      .patch(`/api/v1/prescriptions/${prescriptionId}`)
      .set(authHeader(vet.accessToken))
      .send({ veterinarianNotes: 'Should not be allowed' });

    expect(res.status).toBe(403);
  });

  it('cancels a signed prescription with a cancellation reason', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const createRes = await createPrescription(vet.accessToken, pet.petId);
    const prescriptionId = createRes.body.data.prescription.prescriptionId;
    const request = await getRequestAgent();

    await request.post(`/api/v1/prescriptions/${prescriptionId}/sign`).set(authHeader(vet.accessToken));
    const res = await request
      .post(`/api/v1/prescriptions/${prescriptionId}/cancel`)
      .set(authHeader(vet.accessToken))
      .send({ cancellationReason: 'Patient adverse reaction reported' });

    expect(res.status).toBe(200);
    expect(res.body.data.prescription.status).toBe('cancelled');
  });

  it('rejects cancelling without a cancellationReason', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const createRes = await createPrescription(vet.accessToken, pet.petId);
    const prescriptionId = createRes.body.data.prescription.prescriptionId;
    const request = await getRequestAgent();

    await request.post(`/api/v1/prescriptions/${prescriptionId}/sign`).set(authHeader(vet.accessToken));
    const res = await request
      .post(`/api/v1/prescriptions/${prescriptionId}/cancel`)
      .set(authHeader(vet.accessToken))
      .send({});

    expect(res.status).toBe(400);
  });

  it('rejects cancelling a draft (unsigned) prescription', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const createRes = await createPrescription(vet.accessToken, pet.petId);
    const prescriptionId = createRes.body.data.prescription.prescriptionId;
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/prescriptions/${prescriptionId}/cancel`)
      .set(authHeader(vet.accessToken))
      .send({ cancellationReason: 'Changed my mind' });

    expect(res.status).toBe(400);
  });

  it('soft-deletes a draft prescription and excludes it from the pet listing', async () => {
    const { owner, vet, pet } = await setupPetWithVetAccess();
    const createRes = await createPrescription(vet.accessToken, pet.petId);
    const prescriptionId = createRes.body.data.prescription.prescriptionId;
    const request = await getRequestAgent();

    const deleteRes = await request
      .delete(`/api/v1/prescriptions/${prescriptionId}`)
      .set(authHeader(vet.accessToken));
    expect(deleteRes.status).toBe(200);

    const listRes = await request
      .get(`/api/v1/pets/${pet.petId}/prescriptions`)
      .set(authHeader(owner.accessToken));
    expect(listRes.body.data.prescriptions).toHaveLength(0);
  });

  it('rejects deleting a signed prescription', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const createRes = await createPrescription(vet.accessToken, pet.petId);
    const prescriptionId = createRes.body.data.prescription.prescriptionId;
    const request = await getRequestAgent();

    await request.post(`/api/v1/prescriptions/${prescriptionId}/sign`).set(authHeader(vet.accessToken));
    const res = await request
      .delete(`/api/v1/prescriptions/${prescriptionId}`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(403);
  });
});
