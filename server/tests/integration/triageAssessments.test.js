import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import {
  registerOwner,
  registerApprovedVeterinarian,
  registerApprovedProvider,
  registerAdminDirectly,
  grantVeterinarianAccessToPet,
} from '../helpers/authTestHelper.js';
import { buildPetPayload } from '../helpers/factoryHelper.js';

const createPetForOwner = async (ownerToken, overrides = {}) => {
  const request = await getRequestAgent();
  const res = await request.post('/api/v1/pets').set(authHeader(ownerToken)).send(buildPetPayload(overrides));
  return res.body.data.pet;
};

const basicQuestionnaire = {
  species: 'dog',
  symptomCodes: ['itching'],
  consciousnessStatus: 'normal',
  breathingStatus: 'normal',
  bleedingStatus: 'none',
};

describe('Triage Assessments - Public endpoint', () => {
  it('works without authentication', async () => {
    const request = await getRequestAgent();

    const res = await request.post('/api/v1/triage/assess').send(basicQuestionnaire);

    expect(res.status).toBe(200);
    expect(res.body.data.riskLevel).toBeTruthy();
    expect(res.body.data.disclaimer).toContain('not a veterinary diagnosis');
  });

  it('does not identify or access a real pet record', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/triage/assess')
      .send({ ...basicQuestionnaire, petId: pet.petId });

    expect(res.status).toBe(200);
    expect(res.body.data.pet).toBeUndefined();
    expect(JSON.stringify(res.body.data)).not.toContain(pet.petId);
  });

  it('rejects a request missing species', async () => {
    const request = await getRequestAgent();

    const res = await request.post('/api/v1/triage/assess').send({ symptomCodes: ['itching'] });

    expect(res.status).toBe(400);
  });

  it('rejects protected fields submitted directly', async () => {
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/triage/assess')
      .send({ ...basicQuestionnaire, riskLevel: 'low' });

    expect(res.status).toBe(403);
  });

  it('rejects an oversized payload', async () => {
    const request = await getRequestAgent();

    const res = await request.post('/api/v1/triage/assess').send({
      ...basicQuestionnaire,
      additionalDescription: 'x'.repeat(30_000),
    });

    expect(res.status).toBe(400);
  });
});

describe('Triage Assessments - Authenticated owner endpoint', () => {
  it('lets an owner assess their own pet', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/triage-assessments`)
      .set(authHeader(owner.accessToken))
      .send(basicQuestionnaire);

    expect(res.status).toBe(201);
    expect(res.body.data.assessment.triageAssessmentId).toMatch(/^TRI-\d{6}$/);
    expect(res.body.data.assessment.pet).toBeTruthy();
  });

  it('returns 404 when an owner attempts to assess another owner pet', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const otherOwner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/triage-assessments`)
      .set(authHeader(otherOwner.accessToken))
      .send(basicQuestionnaire);

    expect(res.status).toBe(404);
  });

  it('returns 401 without authentication', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request.post(`/api/v1/pets/${pet.petId}/triage-assessments`).send(basicQuestionnaire);

    expect(res.status).toBe(401);
  });

  it('lists assessments for the owner pet', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    await request
      .post(`/api/v1/pets/${pet.petId}/triage-assessments`)
      .set(authHeader(owner.accessToken))
      .send(basicQuestionnaire);

    const res = await request
      .get(`/api/v1/pets/${pet.petId}/triage-assessments`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.assessments).toHaveLength(1);
  });
});

describe('Triage Assessments - Access control on GET by id', () => {
  const setupAssessment = async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();
    const createRes = await request
      .post(`/api/v1/pets/${pet.petId}/triage-assessments`)
      .set(authHeader(owner.accessToken))
      .send(basicQuestionnaire);
    return { owner, pet, triageAssessmentId: createRes.body.data.assessment.triageAssessmentId };
  };

  it('lets the owning owner view their assessment', async () => {
    const { owner, triageAssessmentId } = await setupAssessment();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/triage-assessments/${triageAssessmentId}`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.assessment.triageAssessmentId).toBe(triageAssessmentId);
  });

  it('lets an admin view any assessment', async () => {
    const { triageAssessmentId } = await setupAssessment();
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/triage-assessments/${triageAssessmentId}`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
  });

  it('returns 403 when a provider attempts to access private triage history', async () => {
    const { triageAssessmentId } = await setupAssessment();
    const provider = await registerApprovedProvider();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/triage-assessments/${triageAssessmentId}`)
      .set(authHeader(provider.accessToken));

    expect(res.status).toBe(403);
  });

  it('returns 403 for an unapproved veterinarian', async () => {
    const { triageAssessmentId } = await setupAssessment();
    const { registerUser } = await import('../helpers/authTestHelper.js');
    const { buildVeterinarianPayload } = await import('../helpers/factoryHelper.js');
    const regRes = await registerUser(buildVeterinarianPayload());
    const unapprovedVetToken = regRes.body?.data?.accessToken;
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/triage-assessments/${triageAssessmentId}`)
      .set(authHeader(unapprovedVetToken));

    expect(res.status).toBe(403);
  });

  it('returns 403 for an approved veterinarian without a valid pet-access grant', async () => {
    const { triageAssessmentId } = await setupAssessment();
    const vet = await registerApprovedVeterinarian();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/triage-assessments/${triageAssessmentId}`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(403);
  });

  it('lets an approved veterinarian with a valid pet-access grant view the assessment', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const vet = await registerApprovedVeterinarian();
    await grantVeterinarianAccessToPet({
      ownerToken: owner.accessToken,
      petId: pet.petId,
      veterinarianId: vet.veterinarianId,
    });

    const request = await getRequestAgent();
    const createRes = await request
      .post(`/api/v1/pets/${pet.petId}/triage-assessments`)
      .set(authHeader(owner.accessToken))
      .send(basicQuestionnaire);
    const triageAssessmentId = createRes.body.data.assessment.triageAssessmentId;

    const res = await request
      .get(`/api/v1/triage-assessments/${triageAssessmentId}`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
  });

  it('returns 404 (not 403) when another owner requests an assessment they do not own', async () => {
    const { triageAssessmentId } = await setupAssessment();
    const otherOwner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/triage-assessments/${triageAssessmentId}`)
      .set(authHeader(otherOwner.accessToken));

    expect(res.status).toBe(404);
  });

  it('returns 404 for a nonexistent triageAssessmentId', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/triage-assessments/TRI-999999')
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(404);
  });
});

describe('Triage Assessments - Emergency request integration', () => {
  const setupHighRiskAssessment = async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();
    const symptomCode = `high_risk_${Math.floor(Math.random() * 1_000_000)}`;
    await request
      .post('/api/v1/admin/triage-rules')
      .set(authHeader(adminToken))
      .send({
        title: 'Test high-risk rule',
        riskLevel: 'high',
        score: 60,
        isRedFlag: true,
        symptomCodes: [symptomCode],
      });

    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const createRes = await request
      .post(`/api/v1/pets/${pet.petId}/triage-assessments`)
      .set(authHeader(owner.accessToken))
      .send({
        species: 'dog',
        symptomCodes: [symptomCode],
        consciousnessStatus: 'normal',
        breathingStatus: 'normal',
        bleedingStatus: 'none',
      });

    return { owner, pet, triageAssessmentId: createRes.body.data.assessment.triageAssessmentId };
  };

  it('creates an emergency request from a high-risk assessment with explicit confirmation', async () => {
    const { owner, triageAssessmentId } = await setupHighRiskAssessment();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/triage-assessments/${triageAssessmentId}/create-emergency-request`)
      .set(authHeader(owner.accessToken))
      .send({ confirmed: true, latitude: 6.9271, longitude: 79.8612 });

    expect(res.status).toBe(201);
    expect(res.body.data.emergencyRequest.triageAssessment).toBeTruthy();
    expect(res.body.data.emergencyRequest.triageRiskLevel).toBe('high');
  });

  it('rejects creation without explicit confirmation', async () => {
    const { owner, triageAssessmentId } = await setupHighRiskAssessment();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/triage-assessments/${triageAssessmentId}/create-emergency-request`)
      .set(authHeader(owner.accessToken))
      .send({ confirmed: false, latitude: 6.9271, longitude: 79.8612 });

    expect(res.status).toBe(400);
  });

  it('rejects creation without a valid location', async () => {
    const { owner, triageAssessmentId } = await setupHighRiskAssessment();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/triage-assessments/${triageAssessmentId}/create-emergency-request`)
      .set(authHeader(owner.accessToken))
      .send({ confirmed: true });

    expect(res.status).toBe(400);
  });

  it('prevents duplicate emergency-request creation from the same assessment', async () => {
    const { owner, triageAssessmentId } = await setupHighRiskAssessment();
    const request = await getRequestAgent();

    const firstRes = await request
      .post(`/api/v1/triage-assessments/${triageAssessmentId}/create-emergency-request`)
      .set(authHeader(owner.accessToken))
      .send({ confirmed: true, latitude: 6.9271, longitude: 79.8612 });
    expect(firstRes.status).toBe(201);

    const secondRes = await request
      .post(`/api/v1/triage-assessments/${triageAssessmentId}/create-emergency-request`)
      .set(authHeader(owner.accessToken))
      .send({ confirmed: true, latitude: 6.9271, longitude: 79.8612 });

    expect(secondRes.status).toBe(409);
  });

  it('returns 404 when another owner attempts to create an emergency request from an assessment they do not own', async () => {
    const { triageAssessmentId } = await setupHighRiskAssessment();
    const otherOwner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/triage-assessments/${triageAssessmentId}/create-emergency-request`)
      .set(authHeader(otherOwner.accessToken))
      .send({ confirmed: true, latitude: 6.9271, longitude: 79.8612 });

    expect(res.status).toBe(404);
  });

  it('does not block manual emergency-request creation after a low-risk assessment', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    await request
      .post(`/api/v1/pets/${pet.petId}/triage-assessments`)
      .set(authHeader(owner.accessToken))
      .send(basicQuestionnaire);

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/emergency-requests`)
      .set(authHeader(owner.accessToken))
      .send({
        latitude: 6.9271,
        longitude: 79.8612,
        ownerReportedUrgency: 'low',
      });

    expect(res.status).toBe(201);
  });
});
