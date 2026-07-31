import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerAdminDirectly, registerOwner } from '../helpers/authTestHelper.js';

describe('Admin Analytics - Access Control', () => {
  it('returns 401 without authentication', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/analytics/summary');

    expect(res.status).toBe(401);
  });

  it('returns 403 for a non-admin (owner)', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/analytics/summary').set(authHeader(owner.accessToken));

    expect(res.status).toBe(403);
  });
});

describe('Admin Analytics - Dashboard Summary', () => {
  it('retrieves the dashboard summary with a generatedAt timestamp', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/analytics/summary').set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.generatedAt).toBeTypeOf('string');
  });
});

describe('Admin Analytics - Date Range Endpoints', () => {
  it('retrieves user growth series with default interval', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/analytics/user-growth').set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.series).toBeInstanceOf(Array);
    expect(res.body.data.appliedFilters.interval).toBe('day');
  });

  it('rejects an invalid interval value', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/analytics/user-growth')
      .query({ interval: 'yearly' })
      .set(authHeader(adminToken));

    expect(res.status).toBe(400);
  });

  it('rejects an invalid startDate', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/analytics/appointments')
      .query({ startDate: 'not-a-date' })
      .set(authHeader(adminToken));

    expect(res.status).toBe(400);
  });

  it('retrieves appointment analytics', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/analytics/appointments').set(authHeader(adminToken));

    expect(res.status).toBe(200);
  });

  it('retrieves emergency analytics', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/analytics/emergencies').set(authHeader(adminToken));

    expect(res.status).toBe(200);
  });

  it('retrieves medical analytics', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/analytics/medical').set(authHeader(adminToken));

    expect(res.status).toBe(200);
  });

  it('retrieves trends', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/analytics/trends').set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.series).toBeInstanceOf(Array);
  });
});

describe('Admin Analytics - Non-Date-Range Endpoints', () => {
  it('retrieves marketplace analytics', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/analytics/marketplace').set(authHeader(adminToken));

    expect(res.status).toBe(200);
  });

  it('retrieves verification analytics', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/analytics/verifications').set(authHeader(adminToken));

    expect(res.status).toBe(200);
  });

  it('retrieves recent activity with the default limit', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/analytics/recent-activity').set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.items).toBeInstanceOf(Array);
    expect(res.body.data.appliedFilters.limit).toBe(20);
  });

  it('respects a custom limit for recent activity', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/analytics/recent-activity')
      .query({ limit: 5 })
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.appliedFilters.limit).toBe(5);
  });

  it('rejects a recent-activity limit above the maximum', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/analytics/recent-activity')
      .query({ limit: 1000 })
      .set(authHeader(adminToken));

    expect(res.status).toBe(400);
  });

  it('rejects a non-integer recent-activity limit', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/analytics/recent-activity')
      .query({ limit: 'abc' })
      .set(authHeader(adminToken));

    expect(res.status).toBe(400);
  });
});
