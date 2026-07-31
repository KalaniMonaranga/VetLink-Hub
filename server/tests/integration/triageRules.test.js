import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerAdminDirectly, registerOwner } from '../helpers/authTestHelper.js';

const buildRulePayload = (overrides = {}) => ({
  title: 'Test triage rule',
  description: 'A rule used for testing',
  symptomCodes: ['vomiting'],
  species: ['dog'],
  riskLevel: 'moderate',
  score: 20,
  ...overrides,
});

const createRuleAsAdmin = async (adminToken, overrides = {}) => {
  const request = await getRequestAgent();
  const res = await request
    .post('/api/v1/admin/triage-rules')
    .set(authHeader(adminToken))
    .send(buildRulePayload(overrides));
  return res.body.data.rule;
};

describe('Triage Rules - Create', () => {
  it('lets an admin create a triage rule', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/admin/triage-rules')
      .set(authHeader(adminToken))
      .send(buildRulePayload());

    expect(res.status).toBe(201);
    expect(res.body.data.rule.ruleId).toMatch(/^TRR-\d{6}$/);
    expect(res.body.data.rule.ruleFamilyId).toBe(res.body.data.rule.ruleId);
    expect(res.body.data.rule.version).toBe(1);
    expect(res.body.data.rule.isActive).toBe(true);
  });

  it('forces isRedFlag to true for critical risk level', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/admin/triage-rules')
      .set(authHeader(adminToken))
      .send(buildRulePayload({ riskLevel: 'critical', score: 100, isRedFlag: false }));

    expect(res.status).toBe(201);
    expect(res.body.data.rule.isRedFlag).toBe(true);
  });

  it('rejects creation with a missing title', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/admin/triage-rules')
      .set(authHeader(adminToken))
      .send(buildRulePayload({ title: '' }));

    expect(res.status).toBe(400);
  });

  it('rejects creation with an invalid riskLevel', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/admin/triage-rules')
      .set(authHeader(adminToken))
      .send(buildRulePayload({ riskLevel: 'catastrophic' }));

    expect(res.status).toBe(400);
  });

  it('rejects creation with a negative score', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/admin/triage-rules')
      .set(authHeader(adminToken))
      .send(buildRulePayload({ score: -5 }));

    expect(res.status).toBe(400);
  });

  it('rejects unsafe operator keys in requiredAnswers', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/admin/triage-rules')
      .set(authHeader(adminToken))
      .send(buildRulePayload({ requiredAnswers: { $where: 'this.value' } }));

    expect(res.status).toBe(400);
  });

  it('rejects non-primitive values in requiredAnswers', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/admin/triage-rules')
      .set(authHeader(adminToken))
      .send(buildRulePayload({ requiredAnswers: { breathingStatus: { nested: true } } }));

    expect(res.status).toBe(400);
  });

  it('returns 403 when a non-admin attempts to create a rule', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/admin/triage-rules')
      .set(authHeader(owner.accessToken))
      .send(buildRulePayload());

    expect(res.status).toBe(403);
  });

  it('returns 401 without authentication', async () => {
    const request = await getRequestAgent();

    const res = await request.post('/api/v1/admin/triage-rules').send(buildRulePayload());

    expect(res.status).toBe(401);
  });
});

describe('Triage Rules - List and Get', () => {
  it('lists all triage rules', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    await createRuleAsAdmin(adminToken, { title: 'Rule A' });
    await createRuleAsAdmin(adminToken, { title: 'Rule B' });
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/triage-rules').set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.rules.length).toBeGreaterThanOrEqual(2);
  });

  it('filters rules by species', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    await createRuleAsAdmin(adminToken, { title: 'Dog-only rule', species: ['dog'] });
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/triage-rules')
      .query({ species: 'dog' })
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.rules.every((r) => r.species.includes('dog'))).toBe(true);
  });

  it('filters rules by riskLevel', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    await createRuleAsAdmin(adminToken, { title: 'High rule', riskLevel: 'high', score: 60 });
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/triage-rules')
      .query({ riskLevel: 'high' })
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.rules.every((r) => r.riskLevel === 'high')).toBe(true);
  });

  it('gets a single triage rule by ruleId', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const rule = await createRuleAsAdmin(adminToken);
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/admin/triage-rules/${rule.ruleId}`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.rule.ruleId).toBe(rule.ruleId);
  });

  it('returns 404 for a nonexistent ruleId', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/triage-rules/TRR-999999')
      .set(authHeader(adminToken));

    expect(res.status).toBe(404);
  });

  it('returns 403 when a non-admin attempts to list rules', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/triage-rules').set(authHeader(owner.accessToken));

    expect(res.status).toBe(403);
  });
});

describe('Triage Rules - Update (versioning)', () => {
  it('creates a new version on update and deactivates the prior version', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const rule = await createRuleAsAdmin(adminToken);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/triage-rules/${rule.ruleId}`)
      .set(authHeader(adminToken))
      .send({ score: 40 });

    expect(res.status).toBe(200);
    expect(res.body.data.rule.version).toBe(2);
    expect(res.body.data.rule.ruleId).not.toBe(rule.ruleId);
    expect(res.body.data.rule.ruleFamilyId).toBe(rule.ruleId);
    expect(res.body.data.rule.score).toBe(40);

    const oldRuleRes = await request
      .get(`/api/v1/admin/triage-rules/${rule.ruleId}`)
      .set(authHeader(adminToken));
    expect(oldRuleRes.body.data.rule.isActive).toBe(false);
  });

  it('rejects an update with an empty body', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const rule = await createRuleAsAdmin(adminToken);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/triage-rules/${rule.ruleId}`)
      .set(authHeader(adminToken))
      .send({});

    expect(res.status).toBe(400);
  });

  it('rejects an update attempting to modify protected fields', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const rule = await createRuleAsAdmin(adminToken);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/triage-rules/${rule.ruleId}`)
      .set(authHeader(adminToken))
      .send({ version: 99 });

    expect(res.status).toBe(403);
  });

  it('rejects an update with an invalid riskLevel', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const rule = await createRuleAsAdmin(adminToken);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/triage-rules/${rule.ruleId}`)
      .set(authHeader(adminToken))
      .send({ riskLevel: 'catastrophic' });

    expect(res.status).toBe(400);
  });

  it('returns 404 when updating a nonexistent ruleId', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .patch('/api/v1/admin/triage-rules/TRR-999999')
      .set(authHeader(adminToken))
      .send({ score: 10 });

    expect(res.status).toBe(404);
  });
});

describe('Triage Rules - Activate/Deactivate', () => {
  it('deactivates an active rule', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const rule = await createRuleAsAdmin(adminToken);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/triage-rules/${rule.ruleId}/deactivate`)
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
      .patch(`/api/v1/admin/triage-rules/${rule.ruleId}/deactivate`)
      .set(authHeader(adminToken));

    const res = await request
      .patch(`/api/v1/admin/triage-rules/${rule.ruleId}/activate`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.rule.isActive).toBe(true);
  });

  it('returns 403 when a non-admin attempts to deactivate a rule', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const rule = await createRuleAsAdmin(adminToken);
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/triage-rules/${rule.ruleId}/deactivate`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(403);
  });
});

describe('Triage Rules - Versions', () => {
  it('lists all versions of a rule after an update', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const rule = await createRuleAsAdmin(adminToken);
    const request = await getRequestAgent();

    const updateRes = await request
      .patch(`/api/v1/admin/triage-rules/${rule.ruleId}`)
      .set(authHeader(adminToken))
      .send({ score: 40 });
    const newVersion = updateRes.body.data.rule;

    const res = await request
      .get(`/api/v1/admin/triage-rules/${rule.ruleId}/versions`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.versions).toHaveLength(2);
    expect(res.body.data.versions.map((v) => v.ruleId).sort()).toEqual(
      [rule.ruleId, newVersion.ruleId].sort()
    );
  });

  it('finding versions from the newest version id still returns the full lineage', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const rule = await createRuleAsAdmin(adminToken);
    const request = await getRequestAgent();

    const updateRes = await request
      .patch(`/api/v1/admin/triage-rules/${rule.ruleId}`)
      .set(authHeader(adminToken))
      .send({ score: 40 });
    const newVersion = updateRes.body.data.rule;

    const res = await request
      .get(`/api/v1/admin/triage-rules/${newVersion.ruleId}/versions`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.versions).toHaveLength(2);
  });
});
