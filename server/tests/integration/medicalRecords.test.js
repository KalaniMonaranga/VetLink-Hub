import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import {
  registerOwner,
  registerApprovedVeterinarian,
  grantVeterinarianAccessToPet,
} from '../helpers/authTestHelper.js';
import { buildPetPayload, buildMedicalRecordPayload } from '../helpers/factoryHelper.js';

const createPetForOwner = async (ownerToken, overrides = {}) => {
  const request = await getRequestAgent();
  const res = await request.post('/api/v1/pets').set(authHeader(ownerToken)).send(buildPetPayload(overrides));
  return res.body.data.pet;
};

/**
 * Sets up an owner with a pet and an approved veterinarian holding an active
 * access grant for that pet - the standard prerequisite for medical record
 * writes.
 */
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

const createMedicalRecord = async (vetToken, petId, overrides = {}) => {
  const request = await getRequestAgent();
  return request
    .post(`/api/v1/medical-records/pets/${petId}`)
    .set(authHeader(vetToken))
    .send(buildMedicalRecordPayload(overrides));
};

describe('Medical Records', () => {
  it('creates a draft medical record with a business ID and pet/vet snapshots', async () => {
    const { vet, pet } = await setupPetWithVetAccess();

    const res = await createMedicalRecord(vet.accessToken, pet.petId);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.record.recordId).toMatch(/^MED-\d{6}$/);
    expect(res.body.data.record.status).toBe('draft');
    expect(res.body.data.record.petSnapshot.petId).toBe(pet.petId);
    expect(res.body.data.record.veterinarianSnapshot.veterinarianId).toBe(vet.veterinarianId);
  });

  it('rejects creation without an active access grant', async () => {
    const owner = await registerOwner();
    const vet = await registerApprovedVeterinarian();
    const pet = await createPetForOwner(owner.accessToken);

    const res = await createMedicalRecord(vet.accessToken, pet.petId);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('rejects creation with a missing recordType', async () => {
    const { vet, pet } = await setupPetWithVetAccess();

    const res = await createMedicalRecord(vet.accessToken, pet.petId, { recordType: undefined });

    expect(res.status).toBe(400);
  });

  it('rejects creation with an invalid diagnosis status', async () => {
    const { vet, pet } = await setupPetWithVetAccess();

    const res = await createMedicalRecord(vet.accessToken, pet.petId, {
      diagnoses: [{ name: 'Something', status: 'not-a-real-status' }],
    });

    expect(res.status).toBe(400);
  });

  it('rejects attempts to directly set protected fields on create', async () => {
    const { vet, pet } = await setupPetWithVetAccess();

    const res = await createMedicalRecord(vet.accessToken, pet.petId, { status: 'signed' });

    expect(res.status).toBe(403);
  });

  it('returns 401 when creating without authentication', async () => {
    const { pet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/medical-records/pets/${pet.petId}`)
      .send(buildMedicalRecordPayload());

    expect(res.status).toBe(401);
  });

  it('returns 403 when an owner attempts to create a medical record', async () => {
    const { owner, pet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/medical-records/pets/${pet.petId}`)
      .set(authHeader(owner.accessToken))
      .send(buildMedicalRecordPayload());

    expect(res.status).toBe(403);
  });

  it('lets the owner list their pet medical records', async () => {
    const { owner, vet, pet } = await setupPetWithVetAccess();
    await createMedicalRecord(vet.accessToken, pet.petId);
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/medical-records/pets/${pet.petId}`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.records).toHaveLength(1);
  });

  it('returns 404 (not 403) when another owner requests a pet they do not own', async () => {
    const { pet } = await setupPetWithVetAccess();
    const otherOwner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/medical-records/pets/${pet.petId}`)
      .set(authHeader(otherOwner.accessToken));

    expect(res.status).toBe(404);
  });

  it('gets a single record by recordId for the owning owner', async () => {
    const { owner, vet, pet } = await setupPetWithVetAccess();
    const createRes = await createMedicalRecord(vet.accessToken, pet.petId);
    const recordId = createRes.body.data.record.recordId;
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/medical-records/${recordId}`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.record.recordId).toBe(recordId);
  });

  it('returns 404 for a nonexistent recordId', async () => {
    const { owner } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/medical-records/MED-999999')
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(404);
  });

  it('updates a draft record for the creating veterinarian', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const createRes = await createMedicalRecord(vet.accessToken, pet.petId);
    const recordId = createRes.body.data.record.recordId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/medical-records/${recordId}`)
      .set(authHeader(vet.accessToken))
      .send({ clinicalNotes: 'Updated notes' });

    expect(res.status).toBe(200);
    expect(res.body.data.record.clinicalNotes).toBe('Updated notes');
  });

  it('rejects an empty update body', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const createRes = await createMedicalRecord(vet.accessToken, pet.petId);
    const recordId = createRes.body.data.record.recordId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/medical-records/${recordId}`)
      .set(authHeader(vet.accessToken))
      .send({});

    expect(res.status).toBe(400);
  });

  it('rejects updates by a veterinarian who did not create the record', async () => {
    const { vet, pet, owner } = await setupPetWithVetAccess();
    const createRes = await createMedicalRecord(vet.accessToken, pet.petId);
    const recordId = createRes.body.data.record.recordId;

    const otherVet = await registerApprovedVeterinarian();
    await grantVeterinarianAccessToPet({
      ownerToken: owner.accessToken,
      petId: pet.petId,
      veterinarianId: otherVet.veterinarianId,
    });
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/medical-records/${recordId}`)
      .set(authHeader(otherVet.accessToken))
      .send({ clinicalNotes: 'Hijacked notes' });

    expect(res.status).toBe(403);
  });

  it('signs a complete draft record, generating a content hash', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const createRes = await createMedicalRecord(vet.accessToken, pet.petId);
    const recordId = createRes.body.data.record.recordId;
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/medical-records/${recordId}/sign`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.record.status).toBe('signed');
    expect(res.body.data.record.contentHash).toBeTypeOf('string');
    expect(res.body.data.record.signedAt).toBeTypeOf('string');
  });

  it('rejects signing a record missing required clinical fields', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const createRes = await createMedicalRecord(vet.accessToken, pet.petId, {
      chiefComplaint: undefined,
      clinicalNotes: undefined,
    });
    const recordId = createRes.body.data.record.recordId;
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/medical-records/${recordId}/sign`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(400);
  });

  it('rejects signing an already-signed record', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const createRes = await createMedicalRecord(vet.accessToken, pet.petId);
    const recordId = createRes.body.data.record.recordId;
    const request = await getRequestAgent();

    await request.post(`/api/v1/medical-records/${recordId}/sign`).set(authHeader(vet.accessToken));
    const res = await request
      .post(`/api/v1/medical-records/${recordId}/sign`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(403);
  });

  it('rejects updating a record after it has been signed', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const createRes = await createMedicalRecord(vet.accessToken, pet.petId);
    const recordId = createRes.body.data.record.recordId;
    const request = await getRequestAgent();

    await request.post(`/api/v1/medical-records/${recordId}/sign`).set(authHeader(vet.accessToken));
    const res = await request
      .patch(`/api/v1/medical-records/${recordId}`)
      .set(authHeader(vet.accessToken))
      .send({ clinicalNotes: 'Should not be allowed' });

    expect(res.status).toBe(403);
  });

  it('soft-deletes a draft record and excludes it from the pet listing', async () => {
    const { owner, vet, pet } = await setupPetWithVetAccess();
    const createRes = await createMedicalRecord(vet.accessToken, pet.petId);
    const recordId = createRes.body.data.record.recordId;
    const request = await getRequestAgent();

    const deleteRes = await request
      .delete(`/api/v1/medical-records/${recordId}`)
      .set(authHeader(vet.accessToken));
    expect(deleteRes.status).toBe(200);

    const listRes = await request
      .get(`/api/v1/medical-records/pets/${pet.petId}`)
      .set(authHeader(owner.accessToken));
    expect(listRes.body.data.records).toHaveLength(0);
  });

  it('creates an amendment for a signed record', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const createRes = await createMedicalRecord(vet.accessToken, pet.petId);
    const recordId = createRes.body.data.record.recordId;
    const request = await getRequestAgent();

    await request.post(`/api/v1/medical-records/${recordId}/sign`).set(authHeader(vet.accessToken));

    const res = await request
      .post(`/api/v1/medical-records/${recordId}/amendments`)
      .set(authHeader(vet.accessToken))
      .send({
        reason: 'Typo in diagnosis',
        correctionSummary: 'Corrected the diagnosis name',
        correctedFields: { diagnosisName: 'Corrected Name' },
      });

    expect(res.status).toBe(201);
    expect(res.body.data.amendment.amendmentId).toMatch(/^AMD-\d{6}$/);
    expect(res.body.data.amendment.originalRecordId).toBe(recordId);
  });

  it('rejects amendments for a draft (unsigned) record', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const createRes = await createMedicalRecord(vet.accessToken, pet.petId);
    const recordId = createRes.body.data.record.recordId;
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/medical-records/${recordId}/amendments`)
      .set(authHeader(vet.accessToken))
      .send({
        reason: 'Typo',
        correctionSummary: 'Fix it',
        correctedFields: { chiefComplaint: 'New complaint' },
      });

    expect(res.status).toBe(400);
  });

  it('rejects an amendment missing a reason', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const createRes = await createMedicalRecord(vet.accessToken, pet.petId);
    const recordId = createRes.body.data.record.recordId;
    const request = await getRequestAgent();

    await request.post(`/api/v1/medical-records/${recordId}/sign`).set(authHeader(vet.accessToken));

    const res = await request
      .post(`/api/v1/medical-records/${recordId}/amendments`)
      .set(authHeader(vet.accessToken))
      .send({ correctionSummary: 'Fix it', correctedFields: { chiefComplaint: 'X' } });

    expect(res.status).toBe(400);
  });

  it('lists amendment history for a record', async () => {
    const { owner, vet, pet } = await setupPetWithVetAccess();
    const createRes = await createMedicalRecord(vet.accessToken, pet.petId);
    const recordId = createRes.body.data.record.recordId;
    const request = await getRequestAgent();

    await request.post(`/api/v1/medical-records/${recordId}/sign`).set(authHeader(vet.accessToken));
    await request
      .post(`/api/v1/medical-records/${recordId}/amendments`)
      .set(authHeader(vet.accessToken))
      .send({
        reason: 'Typo',
        correctionSummary: 'Fix it',
        correctedFields: { chiefComplaint: 'X' },
      });

    const res = await request
      .get(`/api/v1/medical-records/${recordId}/amendments`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.amendments).toHaveLength(1);
  });
});
