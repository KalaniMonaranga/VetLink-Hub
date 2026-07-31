import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import {
  registerOwner,
  registerApprovedVeterinarian,
  registerAdminDirectly,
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

const duplicateItemsPayload = () => [
  { medicationName: 'Amoxicillin', doseText: '10mg', frequency: 'twice daily', duration: '7 days' },
  { medicationName: 'Amoxicillin', doseText: '10mg', frequency: 'twice daily', duration: '7 days' },
];

describe('Conflict Detector - check-conflicts endpoint', () => {
  it('detects a duplicate-therapy conflict between items in the same request', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/prescriptions/check-conflicts`)
      .set(authHeader(vet.accessToken))
      .send({ items: duplicateItemsPayload() });

    expect(res.status).toBe(200);
    expect(res.body.data.summary.totalAlerts).toBeGreaterThanOrEqual(1);
    expect(res.body.data.alerts[0].conflictType).toBe('duplicate_therapy');
    expect(res.body.data.disclaimer).toBeTruthy();
  });

  it('returns zero alerts for non-conflicting items', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/prescriptions/check-conflicts`)
      .set(authHeader(vet.accessToken))
      .send({
        items: [{ medicationName: 'Amoxicillin', doseText: '10mg', frequency: 'once daily', duration: '5 days' }],
      });

    expect(res.status).toBe(200);
    expect(res.body.data.summary.totalAlerts).toBe(0);
    expect(res.body.data.summary.highestSeverity).toBe('none');
  });

  it('rejects an empty items array', async () => {
    const { vet, pet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/prescriptions/check-conflicts`)
      .set(authHeader(vet.accessToken))
      .send({ items: [] });

    expect(res.status).toBe(400);
  });

  it('returns 403 without an active access grant', async () => {
    const owner = await registerOwner();
    const vet = await registerApprovedVeterinarian();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/prescriptions/check-conflicts`)
      .set(authHeader(vet.accessToken))
      .send({ items: duplicateItemsPayload() });

    expect(res.status).toBe(403);
  });

  it('returns 401 without authentication', async () => {
    const { pet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/prescriptions/check-conflicts`)
      .send({ items: duplicateItemsPayload() });

    expect(res.status).toBe(401);
  });

  it('returns 403 when an owner attempts to check conflicts', async () => {
    const { owner, pet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/prescriptions/check-conflicts`)
      .set(authHeader(owner.accessToken))
      .send({ items: duplicateItemsPayload() });

    expect(res.status).toBe(403);
  });
});

describe('Conflict Alerts - created via a drug_drug conflict rule across prescriptions', () => {
  const DRUG_A = 'Tramadol';
  const DRUG_B = 'Sertraline';

  const setupDrugDrugConflictRule = async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const drugARes = await request
      .post('/api/v1/admin/drug-catalog')
      .set(authHeader(adminToken))
      .send({ medicationName: DRUG_A });
    const drugBRes = await request
      .post('/api/v1/admin/drug-catalog')
      .set(authHeader(adminToken))
      .send({ medicationName: DRUG_B });

    await request
      .post('/api/v1/admin/conflict-rules')
      .set(authHeader(adminToken))
      .send({
        conflictType: 'drug_drug',
        severity: 'warning',
        title: 'Serotonergic interaction',
        medicationCodes: [drugARes.body.data.drug.drugId, drugBRes.body.data.drug.drugId],
      });
  };

  const createAndSignPrescription = async (vetToken, petId, medicationName) => {
    const request = await getRequestAgent();
    const createRes = await request
      .post(`/api/v1/pets/${petId}/prescriptions`)
      .set(authHeader(vetToken))
      .send(
        buildPrescriptionPayload({
          items: [{ medicationName, doseText: '10mg', frequency: 'once daily', duration: '7 days' }],
        })
      );
    const prescriptionId = createRes.body.data.prescription.prescriptionId;
    await request.post(`/api/v1/prescriptions/${prescriptionId}/sign`).set(authHeader(vetToken));
    return prescriptionId;
  };

  const triggerConflictAcrossPrescriptions = async () => {
    await setupDrugDrugConflictRule();
    const { owner, vet, pet } = await setupPetWithVetAccess();

    await createAndSignPrescription(vet.accessToken, pet.petId, DRUG_A);
    const request = await getRequestAgent();
    const secondRes = await request
      .post(`/api/v1/pets/${pet.petId}/prescriptions`)
      .set(authHeader(vet.accessToken))
      .send(
        buildPrescriptionPayload({
          items: [{ medicationName: DRUG_B, doseText: '50mg', frequency: 'once daily', duration: '14 days' }],
        })
      );

    return { owner, vet, pet, secondRes };
  };

  it('persists a conflict alert when a new prescription conflicts with an existing signed one', async () => {
    const { secondRes } = await triggerConflictAcrossPrescriptions();

    expect(secondRes.status).toBe(201);
    expect(secondRes.body.data.alerts.length).toBeGreaterThanOrEqual(1);
    expect(secondRes.body.data.alerts[0].conflictType).toBe('drug_drug');
  });

  it('lets the prescribing veterinarian list conflict alerts for the pet', async () => {
    const { vet, pet } = await triggerConflictAcrossPrescriptions();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/pets/${pet.petId}/conflict-alerts`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.alerts.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data.alerts[0].status).toBe('open');
  });

  it('lets the owner also list conflict alerts for their pet', async () => {
    const { owner, pet } = await triggerConflictAcrossPrescriptions();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/pets/${pet.petId}/conflict-alerts`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.alerts.length).toBeGreaterThanOrEqual(1);
  });

  it('returns 404 (not 403) when another owner lists alerts for a pet they do not own', async () => {
    const { pet } = await triggerConflictAcrossPrescriptions();
    const otherOwner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/pets/${pet.petId}/conflict-alerts`)
      .set(authHeader(otherOwner.accessToken));

    expect(res.status).toBe(404);
  });

  it('gets a single conflict alert by id as the prescribing veterinarian', async () => {
    const { vet, pet } = await triggerConflictAcrossPrescriptions();
    const request = await getRequestAgent();

    const listRes = await request
      .get(`/api/v1/pets/${pet.petId}/conflict-alerts`)
      .set(authHeader(vet.accessToken));
    const conflictAlertId = listRes.body.data.alerts[0].conflictAlertId;

    const res = await request
      .get(`/api/v1/conflict-alerts/${conflictAlertId}`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.alert.conflictAlertId).toBe(conflictAlertId);
  });

  it('returns 404 for a nonexistent conflictAlertId', async () => {
    const { vet } = await setupPetWithVetAccess();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/conflict-alerts/CFA-999999')
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(404);
  });

  it('lets the prescribing veterinarian acknowledge an open alert', async () => {
    const { vet, pet } = await triggerConflictAcrossPrescriptions();
    const request = await getRequestAgent();

    const listRes = await request
      .get(`/api/v1/pets/${pet.petId}/conflict-alerts`)
      .set(authHeader(vet.accessToken));
    const conflictAlertId = listRes.body.data.alerts[0].conflictAlertId;

    const res = await request
      .patch(`/api/v1/conflict-alerts/${conflictAlertId}/acknowledge`)
      .set(authHeader(vet.accessToken))
      .send({ acknowledgementNote: 'Reviewed and confirmed acceptable given monitoring plan.' });

    expect(res.status).toBe(200);
    expect(res.body.data.alert.status).toBe('acknowledged');
    expect(res.body.data.alert.acknowledgementNote).toBeTruthy();
  });

  it('rejects acknowledgement with a missing acknowledgementNote', async () => {
    const { vet, pet } = await triggerConflictAcrossPrescriptions();
    const request = await getRequestAgent();

    const listRes = await request
      .get(`/api/v1/pets/${pet.petId}/conflict-alerts`)
      .set(authHeader(vet.accessToken));
    const conflictAlertId = listRes.body.data.alerts[0].conflictAlertId;

    const res = await request
      .patch(`/api/v1/conflict-alerts/${conflictAlertId}/acknowledge`)
      .set(authHeader(vet.accessToken))
      .send({});

    expect(res.status).toBe(400);
  });

  it('rejects acknowledgement by a veterinarian who did not create the alert', async () => {
    const { vet, pet } = await triggerConflictAcrossPrescriptions();
    const request = await getRequestAgent();

    const listRes = await request
      .get(`/api/v1/pets/${pet.petId}/conflict-alerts`)
      .set(authHeader(vet.accessToken));
    const conflictAlertId = listRes.body.data.alerts[0].conflictAlertId;

    const otherVet = await registerApprovedVeterinarian();
    const res = await request
      .patch(`/api/v1/conflict-alerts/${conflictAlertId}/acknowledge`)
      .set(authHeader(otherVet.accessToken))
      .send({ acknowledgementNote: 'Hijack attempt' });

    expect(res.status).toBe(403);
  });

  it('returns 403 when an owner attempts to acknowledge an alert', async () => {
    const { owner, pet } = await triggerConflictAcrossPrescriptions();
    const request = await getRequestAgent();

    const listRes = await request
      .get(`/api/v1/pets/${pet.petId}/conflict-alerts`)
      .set(authHeader(owner.accessToken));
    const conflictAlertId = listRes.body.data.alerts[0].conflictAlertId;

    const res = await request
      .patch(`/api/v1/conflict-alerts/${conflictAlertId}/acknowledge`)
      .set(authHeader(owner.accessToken))
      .send({ acknowledgementNote: 'Should not be allowed' });

    expect(res.status).toBe(403);
  });
});
