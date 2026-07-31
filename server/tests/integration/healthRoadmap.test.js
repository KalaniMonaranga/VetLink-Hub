import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import {
  registerOwner,
  registerApprovedVeterinarian,
  registerAdminDirectly,
  grantVeterinarianAccessToPet,
} from '../helpers/authTestHelper.js';
import { buildPetPayload } from '../helpers/factoryHelper.js';

const createPetForOwner = async (ownerToken, overrides = {}) => {
  const request = await getRequestAgent();
  const res = await request.post('/api/v1/pets').set(authHeader(ownerToken)).send(buildPetPayload(overrides));
  return res.body.data.pet;
};

describe('Health Roadmap - Access', () => {
  it('lets an owner get the health roadmap for their own pet', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/pets/${pet.petId}/health-roadmap`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.roadmap.petSummary.petId).toBe(pet.petId);
    expect(res.body.data.roadmap.disclaimer).toBeTruthy();
    expect(res.body.data.roadmap.weightHistory.trend).toBe('insufficient_data');
  });

  it('returns 404 (not 403) when another owner requests a pet they do not own', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const otherOwner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/pets/${pet.petId}/health-roadmap`)
      .set(authHeader(otherOwner.accessToken));

    expect(res.status).toBe(404);
  });

  it('lets a veterinarian with an active access grant view the roadmap', async () => {
    const owner = await registerOwner();
    const vet = await registerApprovedVeterinarian();
    const pet = await createPetForOwner(owner.accessToken);
    await grantVeterinarianAccessToPet({
      ownerToken: owner.accessToken,
      petId: pet.petId,
      veterinarianId: vet.veterinarianId,
    });
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/pets/${pet.petId}/health-roadmap`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
  });

  it('returns 403 for a veterinarian without an access grant', async () => {
    const owner = await registerOwner();
    const vet = await registerApprovedVeterinarian();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/pets/${pet.petId}/health-roadmap`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(403);
  });

  it('returns 401 without authentication', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request.get(`/api/v1/pets/${pet.petId}/health-roadmap`);

    expect(res.status).toBe(401);
  });
});

describe('Health Roadmap - Vaccination and Weight Sections', () => {
  it('includes a completed event and an overdue booster event for a recorded vaccination', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const pastDue = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString();
    await request
      .post(`/api/v1/pets/${pet.petId}/vaccinations/owner-reported`)
      .set(authHeader(owner.accessToken))
      .send({
        vaccineName: 'Rabies',
        administeredDate: new Date(Date.now() - 400 * 24 * 60 * 60 * 1000).toISOString(),
        nextDueDate: pastDue,
      });

    const res = await request
      .get(`/api/v1/pets/${pet.petId}/health-roadmap`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.roadmap.completedHealthEvents.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data.roadmap.overdueVaccinationEvents.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data.roadmap.vaccinationStatus.totalRecorded).toBe(1);
  });

  it('reports an increasing weight trend for a significant weight gain', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    await request
      .post(`/api/v1/pets/${pet.petId}/weights`)
      .set(authHeader(owner.accessToken))
      .send({ weightKg: 10, recordedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString() });
    await request
      .post(`/api/v1/pets/${pet.petId}/weights`)
      .set(authHeader(owner.accessToken))
      .send({ weightKg: 15, recordedAt: new Date().toISOString() });

    const res = await request
      .get(`/api/v1/pets/${pet.petId}/health-roadmap`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.roadmap.weightHistory.trend).toBe('increasing');
    expect(res.body.data.roadmap.weightHistory.history).toHaveLength(2);
  });

  it('surfaces an active vaccination rule as an upcoming or overdue event for an eligible pet', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    await request
      .post('/api/v1/admin/vaccination-rules')
      .set(authHeader(adminToken))
      .send({
        vaccineName: 'Distemper',
        species: 'dog',
        minimumAgeWeeks: 6,
        required: true,
      });

    const owner = await registerOwner();
    const dateOfBirth = new Date(Date.now() - 20 * 7 * 24 * 60 * 60 * 1000).toISOString();
    const pet = await createPetForOwner(owner.accessToken, { species: 'dog', dateOfBirth });

    const res = await request
      .get(`/api/v1/pets/${pet.petId}/health-roadmap`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    const allEvents = [
      ...res.body.data.roadmap.upcomingVaccinationEvents,
      ...res.body.data.roadmap.overdueVaccinationEvents,
    ];
    expect(allEvents.some((e) => e.title.includes('Distemper'))).toBe(true);
  });

  it('surfaces an active breed-health rule for a matching breed and species', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    await request
      .post('/api/v1/admin/breed-health-rules')
      .set(authHeader(adminToken))
      .send({
        species: 'dog',
        breed: 'Labrador Retriever',
        title: 'Hip dysplasia screening',
        severity: 'important',
      });

    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken, {
      species: 'dog',
      breed: 'Labrador Retriever',
    });

    const res = await request
      .get(`/api/v1/pets/${pet.petId}/health-roadmap`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.roadmap.breedHealthAwareness.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data.roadmap.breedHealthAwareness[0].title).toBe('Hip dysplasia screening');
  });
});

describe('Health Roadmap - Regenerate', () => {
  it('regenerates the roadmap and triggers notification creation without error', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/health-roadmap/regenerate`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.roadmap.generatedAt).toBeTruthy();
  });

  it('returns 404 when regenerating for a pet the owner does not own', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const otherOwner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/health-roadmap/regenerate`)
      .set(authHeader(otherOwner.accessToken));

    expect(res.status).toBe(404);
  });
});
