import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerOwner } from '../helpers/authTestHelper.js';
import { buildPetPayload } from '../helpers/factoryHelper.js';

const createPet = async (accessToken, overrides = {}) => {
  const request = await getRequestAgent();
  return request.post('/api/v1/pets').set(authHeader(accessToken)).send(buildPetPayload(overrides));
};

describe('Pets', () => {
  it('creates a pet and generates a business ID', async () => {
    const { accessToken } = await registerOwner();

    const res = await createPet(accessToken);

    expect(res.status).toBe(201);
    expect(res.body.data.pet.petId).toMatch(/^PET-\d{6}$/);
    expect(res.body.data.pet.passportCode).toBeTypeOf('string');
    expect(res.body.data.pet.isActive).toBe(true);
  });

  it('rejects pet creation with an invalid species', async () => {
    const { accessToken } = await registerOwner();

    const res = await createPet(accessToken, { species: 'dragon' });

    expect(res.status).toBe(400);
  });

  it('lists only the authenticated owner\'s pets', async () => {
    const owner1 = await registerOwner();
    const owner2 = await registerOwner();
    const request = await getRequestAgent();

    await createPet(owner1.accessToken);
    await createPet(owner2.accessToken);

    const res = await request.get('/api/v1/pets').set(authHeader(owner1.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.pets).toHaveLength(1);
  });

  it('returns 404 (not 403) when an owner requests another owner\'s pet', async () => {
    const owner1 = await registerOwner();
    const owner2 = await registerOwner();
    const request = await getRequestAgent();

    const createRes = await createPet(owner1.accessToken);
    const petId = createRes.body.data.pet.petId;

    const res = await request.get(`/api/v1/pets/${petId}`).set(authHeader(owner2.accessToken));

    expect(res.status).toBe(404);
  });

  it('blocks direct modification of protected fields', async () => {
    const { accessToken } = await registerOwner();
    const request = await getRequestAgent();

    const createRes = await createPet(accessToken);
    const petId = createRes.body.data.pet.petId;

    const res = await request
      .patch(`/api/v1/pets/${petId}`)
      .set(authHeader(accessToken))
      .send({ petId: 'PET-999999', passportCode: 'hacked' });

    expect(res.status).toBe(403);
  });

  it('soft-deletes a pet and excludes it from the listing', async () => {
    const { accessToken } = await registerOwner();
    const request = await getRequestAgent();

    const createRes = await createPet(accessToken);
    const petId = createRes.body.data.pet.petId;

    const deleteRes = await request.delete(`/api/v1/pets/${petId}`).set(authHeader(accessToken));
    expect(deleteRes.status).toBe(200);

    const listRes = await request.get('/api/v1/pets').set(authHeader(accessToken));
    expect(listRes.body.data.pets).toHaveLength(0);
  });

  it('rejects duplicate microchip numbers', async () => {
    const { accessToken } = await registerOwner();

    await createPet(accessToken, { microchipNumber: 'CHIP-0001' });
    const second = await createPet(accessToken, { microchipNumber: 'CHIP-0001' });

    expect(second.status).toBe(409);
  });

  it('returns the Pet Passport with a non-diagnostic medical summary placeholder', async () => {
    const { accessToken } = await registerOwner();
    const request = await getRequestAgent();

    const createRes = await createPet(accessToken);
    const petId = createRes.body.data.pet.petId;

    const res = await request.get(`/api/v1/pets/${petId}/passport`).set(authHeader(accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.medicalSummary.status).toBe('Not implemented yet');
  });
});
