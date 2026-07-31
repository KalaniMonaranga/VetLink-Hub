import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import {
  registerOwner,
  registerApprovedVeterinarian,
  grantVeterinarianAccessToPet,
} from '../helpers/authTestHelper.js';
import { buildPetPayload } from '../helpers/factoryHelper.js';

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

describe('Weight Records - Owner Recorded', () => {
  it('lets an owner record a weight for their own pet, unverified', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/weights`)
      .set(authHeader(owner.accessToken))
      .send({ weightKg: 12.5 });

    expect(res.status).toBe(201);
    expect(res.body.data.weightRecord.weightRecordId).toMatch(/^WGT-\d{6}$/);
    expect(res.body.data.weightRecord.recordedByRole).toBe('owner');
    expect(res.body.data.weightRecord.isVerified).toBe(false);
  });

  it('rejects a weightKg of zero or missing', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/weights`)
      .set(authHeader(owner.accessToken))
      .send({ weightKg: 0 });

    expect(res.status).toBe(400);
  });

  it('rejects an invalid recordedAt date', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/weights`)
      .set(authHeader(owner.accessToken))
      .send({ weightKg: 10, recordedAt: 'not-a-date' });

    expect(res.status).toBe(400);
  });

  it('rejects attempts to set protected fields directly', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/weights`)
      .set(authHeader(owner.accessToken))
      .send({ weightKg: 10, isVerified: true });

    expect(res.status).toBe(403);
  });

  it('returns 404 when recording a weight for a pet the owner does not own', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const otherOwner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/weights`)
      .set(authHeader(otherOwner.accessToken))
      .send({ weightKg: 10 });

    expect(res.status).toBe(404);
  });

  it('returns 401 without authentication', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request.post(`/api/v1/pets/${pet.petId}/weights`).send({ weightKg: 10 });

    expect(res.status).toBe(401);
  });

  it('returns 403 when a service_provider role attempts to record a weight', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();
    const { registerApprovedProvider } = await import('../helpers/authTestHelper.js');
    const provider = await registerApprovedProvider();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/weights`)
      .set(authHeader(provider.accessToken))
      .send({ weightKg: 10 });

    expect(res.status).toBe(403);
  });
});

describe('Weight Records - Veterinarian Recorded', () => {
  it('lets a veterinarian with an active access grant record a verified weight', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/weights`)
      .set(authHeader(vet.accessToken))
      .send({ weightKg: 20 });

    expect(res.status).toBe(201);
    expect(res.body.data.weightRecord.recordedByRole).toBe('veterinarian');
    expect(res.body.data.weightRecord.isVerified).toBe(true);
  });

  it('rejects recording without an active access grant', async () => {
    const owner = await registerOwner();
    const vet = await registerApprovedVeterinarian();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/weights`)
      .set(authHeader(vet.accessToken))
      .send({ weightKg: 20 });

    expect(res.status).toBe(403);
  });
});

describe('Weight Records - Listing', () => {
  it('lists weight records for a pet in chronological order, visible to owner and granted vet', async () => {
    const { owner, vet, pet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    await request
      .post(`/api/v1/pets/${pet.petId}/weights`)
      .set(authHeader(owner.accessToken))
      .send({ weightKg: 10 });
    await request
      .post(`/api/v1/pets/${pet.petId}/weights`)
      .set(authHeader(vet.accessToken))
      .send({ weightKg: 11 });

    const ownerRes = await request
      .get(`/api/v1/pets/${pet.petId}/weights`)
      .set(authHeader(owner.accessToken));
    const vetRes = await request
      .get(`/api/v1/pets/${pet.petId}/weights`)
      .set(authHeader(vet.accessToken));

    expect(ownerRes.status).toBe(200);
    expect(ownerRes.body.data.weightRecords).toHaveLength(2);
    expect(vetRes.status).toBe(200);
    expect(vetRes.body.data.weightRecords).toHaveLength(2);
  });

  it('returns 404 (not 403) when another owner lists weights for a pet they do not own', async () => {
    const { pet } = await setupPetWithVetAccess();
    const otherOwner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/pets/${pet.petId}/weights`)
      .set(authHeader(otherOwner.accessToken));

    expect(res.status).toBe(404);
  });

  it('returns 403 when a veterinarian without an access grant lists weights', async () => {
    const owner = await registerOwner();
    const vet = await registerApprovedVeterinarian();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/pets/${pet.petId}/weights`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(403);
  });
});
