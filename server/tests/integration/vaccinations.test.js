import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import {
  registerOwner,
  registerApprovedVeterinarian,
  grantVeterinarianAccessToPet,
} from '../helpers/authTestHelper.js';
import { buildPetPayload, buildVaccinationPayload } from '../helpers/factoryHelper.js';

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

describe('Vaccinations - Owner Reported', () => {
  it('lets an owner add an owner-reported vaccination for their pet', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/vaccinations/owner-reported`)
      .set(authHeader(owner.accessToken))
      .send(buildVaccinationPayload());

    expect(res.status).toBe(201);
    expect(res.body.data.vaccination.vaccinationId).toMatch(/^VAC-\d{6}$/);
    expect(res.body.data.vaccination.source).toBe('owner_reported');
    expect(res.body.data.vaccination.verificationStatus).toBe('unverified');
  });

  it('rejects owner-reported vaccination with a missing vaccineName', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/vaccinations/owner-reported`)
      .set(authHeader(owner.accessToken))
      .send(buildVaccinationPayload({ vaccineName: '' }));

    expect(res.status).toBe(400);
  });

  it('rejects a nextDueDate before the administeredDate', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/vaccinations/owner-reported`)
      .set(authHeader(owner.accessToken))
      .send(
        buildVaccinationPayload({
          administeredDate: '2026-01-10',
          nextDueDate: '2026-01-01',
        })
      );

    expect(res.status).toBe(400);
  });

  it('returns 403 when a veterinarian attempts to add an owner-reported vaccination', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/vaccinations/owner-reported`)
      .set(authHeader(vet.accessToken))
      .send(buildVaccinationPayload());

    expect(res.status).toBe(403);
  });

  it('returns 401 without authentication', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/vaccinations/owner-reported`)
      .send(buildVaccinationPayload());

    expect(res.status).toBe(401);
  });

  it('lists upcoming vaccinations due within 30 days', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const soon = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
    await request
      .post(`/api/v1/pets/${pet.petId}/vaccinations/owner-reported`)
      .set(authHeader(owner.accessToken))
      .send(buildVaccinationPayload({ nextDueDate: soon }));

    const farFuture = new Date(Date.now() + 200 * 24 * 60 * 60 * 1000).toISOString();
    await request
      .post(`/api/v1/pets/${pet.petId}/vaccinations/owner-reported`)
      .set(authHeader(owner.accessToken))
      .send(buildVaccinationPayload({ nextDueDate: farFuture }));

    const res = await request
      .get(`/api/v1/pets/${pet.petId}/vaccinations/upcoming`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.vaccinations).toHaveLength(1);
  });
});

describe('Vaccinations - Veterinarian Recorded', () => {
  it('records a veterinarian vaccination as verified with an active access grant', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/vaccinations`)
      .set(authHeader(vet.accessToken))
      .send(buildVaccinationPayload());

    expect(res.status).toBe(201);
    expect(res.body.data.vaccination.source).toBe('veterinarian_recorded');
    expect(res.body.data.vaccination.verificationStatus).toBe('verified');
  });

  it('rejects recording without an active access grant', async () => {
    const owner = await registerOwner();
    const vet = await registerApprovedVeterinarian();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/vaccinations`)
      .set(authHeader(vet.accessToken))
      .send(buildVaccinationPayload());

    expect(res.status).toBe(403);
  });

  it('lists vaccinations for a pet visible to both owner and granted veterinarian', async () => {
    const { owner, vet, pet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    await request
      .post(`/api/v1/pets/${pet.petId}/vaccinations`)
      .set(authHeader(vet.accessToken))
      .send(buildVaccinationPayload());

    const ownerRes = await request
      .get(`/api/v1/pets/${pet.petId}/vaccinations`)
      .set(authHeader(owner.accessToken));
    const vetRes = await request
      .get(`/api/v1/pets/${pet.petId}/vaccinations`)
      .set(authHeader(vet.accessToken));

    expect(ownerRes.status).toBe(200);
    expect(ownerRes.body.data.vaccinations).toHaveLength(1);
    expect(vetRes.status).toBe(200);
    expect(vetRes.body.data.vaccinations).toHaveLength(1);
  });

  it('returns 404 (not 403) when another owner requests a pet they do not own', async () => {
    const { pet } = await setupPetWithVetAccess();
    const otherOwner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/pets/${pet.petId}/vaccinations`)
      .set(authHeader(otherOwner.accessToken));

    expect(res.status).toBe(404);
  });

  it('updates a veterinarian-recorded vaccination by its creator', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const createRes = await request
      .post(`/api/v1/pets/${pet.petId}/vaccinations`)
      .set(authHeader(vet.accessToken))
      .send(buildVaccinationPayload());
    const vaccinationId = createRes.body.data.vaccination.vaccinationId;

    const res = await request
      .patch(`/api/v1/vaccinations/${vaccinationId}`)
      .set(authHeader(vet.accessToken))
      .send({ notes: 'Updated notes', administeredDate: new Date().toISOString() });

    expect(res.status).toBe(200);
    expect(res.body.data.vaccination.notes).toBe('Updated notes');
  });

  it('rejects updates attempting to change protected fields', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const createRes = await request
      .post(`/api/v1/pets/${pet.petId}/vaccinations`)
      .set(authHeader(vet.accessToken))
      .send(buildVaccinationPayload());
    const vaccinationId = createRes.body.data.vaccination.vaccinationId;

    const res = await request
      .patch(`/api/v1/vaccinations/${vaccinationId}`)
      .set(authHeader(vet.accessToken))
      .send({ verificationStatus: 'unverified' });

    expect(res.status).toBe(403);
  });

  it('rejects updates by a veterinarian who did not create the record', async () => {
    const { owner, vet, pet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const createRes = await request
      .post(`/api/v1/pets/${pet.petId}/vaccinations`)
      .set(authHeader(vet.accessToken))
      .send(buildVaccinationPayload());
    const vaccinationId = createRes.body.data.vaccination.vaccinationId;

    const otherVet = await registerApprovedVeterinarian();
    await grantVeterinarianAccessToPet({
      ownerToken: owner.accessToken,
      petId: pet.petId,
      veterinarianId: otherVet.veterinarianId,
    });

    const res = await request
      .patch(`/api/v1/vaccinations/${vaccinationId}`)
      .set(authHeader(otherVet.accessToken))
      .send({ notes: 'Hijack attempt', administeredDate: new Date().toISOString() });

    expect(res.status).toBe(403);
  });

  it('returns 404 for updating a nonexistent vaccinationId', async () => {
    const { vet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const res = await request
      .patch('/api/v1/vaccinations/VAC-999999')
      .set(authHeader(vet.accessToken))
      .send({ notes: 'x', administeredDate: new Date().toISOString() });

    expect(res.status).toBe(404);
  });

  it('verifies an owner-reported (unverified) vaccination', async () => {
    const { owner, vet, pet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const createRes = await request
      .post(`/api/v1/pets/${pet.petId}/vaccinations/owner-reported`)
      .set(authHeader(owner.accessToken))
      .send(buildVaccinationPayload());
    const vaccinationId = createRes.body.data.vaccination.vaccinationId;

    const res = await request
      .patch(`/api/v1/vaccinations/${vaccinationId}/verify`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.vaccination.verificationStatus).toBe('verified');
  });

  it('rejects re-verifying an already-verified vaccination', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const createRes = await request
      .post(`/api/v1/pets/${pet.petId}/vaccinations`)
      .set(authHeader(vet.accessToken))
      .send(buildVaccinationPayload());
    const vaccinationId = createRes.body.data.vaccination.vaccinationId;

    const res = await request
      .patch(`/api/v1/vaccinations/${vaccinationId}/verify`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(400);
  });

  it('returns 403 when an owner attempts to verify a vaccination', async () => {
    const { owner, pet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const createRes = await request
      .post(`/api/v1/pets/${pet.petId}/vaccinations/owner-reported`)
      .set(authHeader(owner.accessToken))
      .send(buildVaccinationPayload());
    const vaccinationId = createRes.body.data.vaccination.vaccinationId;

    const res = await request
      .patch(`/api/v1/vaccinations/${vaccinationId}/verify`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(403);
  });
});
