import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerAdminDirectly, registerOwner } from '../helpers/authTestHelper.js';

const buildDrugPayload = (overrides = {}) => ({
  medicationName: 'Amoxicillin',
  genericName: 'Amoxicillin',
  aliases: ['Amoxil'],
  drugClass: 'antibiotic',
  ...overrides,
});

const createDrugAsAdmin = async (adminToken, overrides = {}) => {
  const request = await getRequestAgent();
  const res = await request
    .post('/api/v1/admin/drug-catalog')
    .set(authHeader(adminToken))
    .send(buildDrugPayload(overrides));
  return res.body.data.drug;
};

describe('Drug Catalog - Create', () => {
  it('lets an admin create a drug catalog item', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/admin/drug-catalog')
      .set(authHeader(adminToken))
      .send(buildDrugPayload());

    expect(res.status).toBe(201);
    expect(res.body.data.drug.drugId).toMatch(/^DRG-\d{6}$/);
    expect(res.body.data.drug.version).toBe(1);
    expect(res.body.data.drug.isActive).toBe(true);
  });

  it('rejects creation with a missing medicationName', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/admin/drug-catalog')
      .set(authHeader(adminToken))
      .send(buildDrugPayload({ medicationName: '' }));

    expect(res.status).toBe(400);
  });

  it('rejects creation when aliases is not an array', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/admin/drug-catalog')
      .set(authHeader(adminToken))
      .send(buildDrugPayload({ aliases: 'Amoxil' }));

    expect(res.status).toBe(400);
  });

  it('returns 403 when a non-admin attempts to create a drug catalog item', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/admin/drug-catalog')
      .set(authHeader(owner.accessToken))
      .send(buildDrugPayload());

    expect(res.status).toBe(403);
  });

  it('returns 401 without authentication', async () => {
    const request = await getRequestAgent();

    const res = await request.post('/api/v1/admin/drug-catalog').send(buildDrugPayload());

    expect(res.status).toBe(401);
  });
});

describe('Drug Catalog - List and Get', () => {
  it('lists all drug catalog items', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    await createDrugAsAdmin(adminToken, { medicationName: 'Amoxicillin' });
    await createDrugAsAdmin(adminToken, { medicationName: 'Metronidazole' });
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/drug-catalog').set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.drugs.length).toBeGreaterThanOrEqual(2);
  });

  it('gets a single drug catalog item by drugId', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const drug = await createDrugAsAdmin(adminToken);
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/admin/drug-catalog/${drug.drugId}`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.drug.drugId).toBe(drug.drugId);
  });

  it('returns 404 for a nonexistent drugId', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/drug-catalog/DRG-999999')
      .set(authHeader(adminToken));

    expect(res.status).toBe(404);
  });

  it('returns 403 when a non-admin attempts to list drug catalog items', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/drug-catalog').set(authHeader(owner.accessToken));

    expect(res.status).toBe(403);
  });
});

describe('Drug Catalog - Update (versioning)', () => {
  it('creates a new version on update and deactivates the prior version', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const drug = await createDrugAsAdmin(adminToken);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/drug-catalog/${drug.drugId}`)
      .set(authHeader(adminToken))
      .send({ genericName: 'Updated Generic Name' });

    expect(res.status).toBe(200);
    expect(res.body.data.drug.version).toBe(2);
    expect(res.body.data.drug.drugId).not.toBe(drug.drugId);
    expect(res.body.data.drug.genericName).toBe('Updated Generic Name');

    const oldDrugRes = await request
      .get(`/api/v1/admin/drug-catalog/${drug.drugId}`)
      .set(authHeader(adminToken));
    expect(oldDrugRes.body.data.drug.isActive).toBe(false);
  });

  it('rejects an update with an empty body', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const drug = await createDrugAsAdmin(adminToken);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/drug-catalog/${drug.drugId}`)
      .set(authHeader(adminToken))
      .send({});

    expect(res.status).toBe(400);
  });

  it('rejects an update attempting to modify protected fields', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const drug = await createDrugAsAdmin(adminToken);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/drug-catalog/${drug.drugId}`)
      .set(authHeader(adminToken))
      .send({ version: 99 });

    expect(res.status).toBe(403);
  });

  it('returns 404 when updating a nonexistent drugId', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .patch('/api/v1/admin/drug-catalog/DRG-999999')
      .set(authHeader(adminToken))
      .send({ genericName: 'x' });

    expect(res.status).toBe(404);
  });
});

describe('Drug Catalog - Activate/Deactivate', () => {
  it('deactivates an active drug catalog item', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const drug = await createDrugAsAdmin(adminToken);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/drug-catalog/${drug.drugId}/deactivate`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.drug.isActive).toBe(false);
    expect(res.body.data.drug.effectiveTo).toBeTruthy();
  });

  it('reactivates a deactivated drug catalog item', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const drug = await createDrugAsAdmin(adminToken);
    const request = await getRequestAgent();

    await request
      .patch(`/api/v1/admin/drug-catalog/${drug.drugId}/deactivate`)
      .set(authHeader(adminToken));

    const res = await request
      .patch(`/api/v1/admin/drug-catalog/${drug.drugId}/activate`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.drug.isActive).toBe(true);
  });

  it('returns 404 when deactivating a nonexistent drugId', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .patch('/api/v1/admin/drug-catalog/DRG-999999/deactivate')
      .set(authHeader(adminToken));

    expect(res.status).toBe(404);
  });

  it('returns 403 when a non-admin attempts to deactivate a drug catalog item', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const drug = await createDrugAsAdmin(adminToken);
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/drug-catalog/${drug.drugId}/deactivate`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(403);
  });
});
