import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerAdminDirectly, registerOwner } from '../helpers/authTestHelper.js';

const buildRulePayload = (overrides = {}) => ({
  vaccineName: 'Rabies',
  species: 'dog',
  minimumAgeWeeks: 12,
  maximumAgeWeeks: 16,
  initialDoseCount: 1,
  intervalDays: 365,
  required: true,
  ...overrides,
});

const createRuleAsAdmin = async (adminToken, overrides = {}) => {
  const request = await getRequestAgent();
  const res = await request
    .post('/api/v1/admin/vaccination-rules')
    .set(authHeader(adminToken))
    .send(buildRulePayload(overrides));
  return res.body.data.rule;
};

describe('Vaccination Rules - Create', () => {
  it('lets an admin create a vaccination rule', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/admin/vaccination-rules')
      .set(authHeader(adminToken))
      .send(buildRulePayload());

    expect(res.status).toBe(201);
    expect(res.body.data.rule.ruleId).toMatch(/^VCR-\d{6}$/);
    expect(res.body.data.rule.version).toBe(1);
    expect(res.body.data.rule.isActive).toBe(true);
  });

  it('rejects creation with a missing vaccineName', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/admin/vaccination-rules')
      .set(authHeader(adminToken))
      .send(buildRulePayload({ vaccineName: '' }));

    expect(res.status).toBe(400);
  });

  it('rejects creation with an invalid species', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/admin/vaccination-rules')
      .set(authHeader(adminToken))
      .send(buildRulePayload({ species: 'dragon' }));

    expect(res.status).toBe(400);
  });

  it('rejects creation when minimumAgeWeeks exceeds maximumAgeWeeks', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/admin/vaccination-rules')
      .set(authHeader(adminToken))
      .send(buildRulePayload({ minimumAgeWeeks: 20, maximumAgeWeeks: 10 }));

    expect(res.status).toBe(400);
  });

  it('returns 403 when a non-admin attempts to create a rule', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/admin/vaccination-rules')
      .set(authHeader(owner.accessToken))
      .send(buildRulePayload());

    expect(res.status).toBe(403);
  });

  it('returns 401 without authentication', async () => {
    const request = await getRequestAgent();

    const res = await request.post('/api/v1/admin/vaccination-rules').send(buildRulePayload());

    expect(res.status).toBe(401);
  });
});

describe('Vaccination Rules - List and Get', () => {
  it('lists all vaccination rules', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    await createRuleAsAdmin(adminToken, { vaccineName: 'Rabies' });
    await createRuleAsAdmin(adminToken, { vaccineName: 'Parvovirus' });
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/vaccination-rules').set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.rules.length).toBeGreaterThanOrEqual(2);
  });

  it('gets a single vaccination rule by ruleId', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const rule = await createRuleAsAdmin(adminToken);
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/admin/vaccination-rules/${rule.ruleId}`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.rule.ruleId).toBe(rule.ruleId);
  });

  it('returns 404 for a nonexistent ruleId', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/vaccination-rules/VCR-999999')
      .set(authHeader(adminToken));

    expect(res.status).toBe(404);
  });

  it('returns 403 when a non-admin attempts to list rules', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/vaccination-rules').set(authHeader(owner.accessToken));

    expect(res.status).toBe(403);
  });
});

describe('Vaccination Rules - Update (versioning)', () => {
  it('creates a new version on update and deactivates the prior version', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const rule = await createRuleAsAdmin(adminToken);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/vaccination-rules/${rule.ruleId}`)
      .set(authHeader(adminToken))
      .send({ intervalDays: 730 });

    expect(res.status).toBe(200);
    expect(res.body.data.rule.version).toBe(2);
    expect(res.body.data.rule.ruleId).not.toBe(rule.ruleId);
    expect(res.body.data.rule.intervalDays).toBe(730);

    const oldRuleRes = await request
      .get(`/api/v1/admin/vaccination-rules/${rule.ruleId}`)
      .set(authHeader(adminToken));
    expect(oldRuleRes.body.data.rule.isActive).toBe(false);
  });

  it('rejects an update with an empty body', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const rule = await createRuleAsAdmin(adminToken);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/vaccination-rules/${rule.ruleId}`)
      .set(authHeader(adminToken))
      .send({});

    expect(res.status).toBe(400);
  });

  it('rejects an update attempting to modify protected fields', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const rule = await createRuleAsAdmin(adminToken);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/vaccination-rules/${rule.ruleId}`)
      .set(authHeader(adminToken))
      .send({ version: 99 });

    expect(res.status).toBe(403);
  });

  it('rejects an update with an invalid species', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const rule = await createRuleAsAdmin(adminToken);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/vaccination-rules/${rule.ruleId}`)
      .set(authHeader(adminToken))
      .send({ species: 'dragon' });

    expect(res.status).toBe(400);
  });

  it('returns 404 when updating a nonexistent ruleId', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .patch('/api/v1/admin/vaccination-rules/VCR-999999')
      .set(authHeader(adminToken))
      .send({ intervalDays: 100 });

    expect(res.status).toBe(404);
  });
});

describe('Vaccination Rules - Activate/Deactivate', () => {
  it('deactivates an active rule', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const rule = await createRuleAsAdmin(adminToken);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/vaccination-rules/${rule.ruleId}/deactivate`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.rule.isActive).toBe(false);
    expect(res.body.data.rule.effectiveTo).toBeTruthy();
  });

  it('reactivates a deactivated rule', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const rule = await createRuleAsAdmin(adminToken);
    const request = await getRequestAgent();

    await request
      .patch(`/api/v1/admin/vaccination-rules/${rule.ruleId}/deactivate`)
      .set(authHeader(adminToken));

    const res = await request
      .patch(`/api/v1/admin/vaccination-rules/${rule.ruleId}/activate`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.rule.isActive).toBe(true);
  });

  it('returns 404 when deactivating a nonexistent ruleId', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .patch('/api/v1/admin/vaccination-rules/VCR-999999/deactivate')
      .set(authHeader(adminToken));

    expect(res.status).toBe(404);
  });

  it('returns 403 when a non-admin attempts to deactivate a rule', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const rule = await createRuleAsAdmin(adminToken);
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/vaccination-rules/${rule.ruleId}/deactivate`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(403);
  });
});
