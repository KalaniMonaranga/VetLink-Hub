import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerAdminDirectly, registerOwner } from '../helpers/authTestHelper.js';

const generateReport = async (adminToken, overrides = {}) => {
  const request = await getRequestAgent();
  return request
    .post('/api/v1/admin/reports/generate')
    .set(authHeader(adminToken))
    .send({ reportType: 'system_overview', ...overrides });
};

describe('System Reports - Access Control', () => {
  it('returns 401 without authentication', async () => {
    const request = await getRequestAgent();

    const res = await request.post('/api/v1/admin/reports/generate').send({ reportType: 'system_overview' });

    expect(res.status).toBe(401);
  });

  it('returns 403 for a non-admin (owner)', async () => {
    const owner = await registerOwner();

    const res = await generateReport(owner.accessToken);

    expect(res.status).toBe(403);
  });
});

describe('System Reports - Generation', () => {
  it('generates a system_overview report in JSON format', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();

    const res = await generateReport(adminToken);

    expect(res.status).toBe(201);
    expect(res.body.data.report.reportId).toMatch(/^RPT-\d{6}$/);
    expect(res.body.data.report.status).toBe('completed');
    expect(res.body.data.report.format).toBe('json');
    expect(res.body.data.report.rowCount).toBeGreaterThan(0);
  });

  it('rejects an empty request body', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.post('/api/v1/admin/reports/generate').set(authHeader(adminToken)).send({});

    expect(res.status).toBe(400);
  });

  it('rejects an invalid reportType', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();

    const res = await generateReport(adminToken, { reportType: 'not-a-real-report' });

    expect(res.status).toBe(400);
  });

  it('rejects an endDate before startDate', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();

    const res = await generateReport(adminToken, {
      startDate: '2026-02-10',
      endDate: '2026-02-01',
    });

    expect(res.status).toBe(400);
  });

  it('rejects a date range exceeding the maximum allowed span', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();

    const res = await generateReport(adminToken, {
      startDate: '2020-01-01',
      endDate: '2026-01-01',
    });

    expect(res.status).toBe(400);
  });

  it('generates a report as CSV with the correct content type', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/admin/reports/generate')
      .set(authHeader(adminToken))
      .send({ reportType: 'verification_backlog', format: 'csv' });

    expect(res.status).toBe(201);
    expect(res.headers['content-type']).toMatch(/text\/csv/);
  });

  it('generates each supported reportType successfully', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const reportTypes = [
      'system_overview',
      'user_growth',
      'verification_backlog',
      'appointment_performance',
      'emergency_performance',
      'medical_activity',
      'marketplace_performance',
      'adoption_performance',
      'review_summary',
      'audit_summary',
    ];

    for (const reportType of reportTypes) {
      const res = await generateReport(adminToken, { reportType });
      expect(res.status, `reportType ${reportType} should succeed`).toBe(201);
      expect(res.body.data.report.status).toBe('completed');
    }
  });
});

describe('System Reports - Listing and Retrieval', () => {
  it('lists generated reports with pagination', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    await generateReport(adminToken);
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/reports').set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.items.length).toBeGreaterThan(0);
    expect(res.body.data.pagination.page).toBe(1);
  });

  it('list results omit the summary payload', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    await generateReport(adminToken);
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/reports').set(authHeader(adminToken));

    expect(res.body.data.items[0].summary).toBeUndefined();
  });

  it('filters reports by reportType', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    await generateReport(adminToken, { reportType: 'review_summary' });
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/reports')
      .query({ reportType: 'review_summary' })
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.items.every((r) => r.reportType === 'review_summary')).toBe(true);
  });

  it('rejects an invalid reportType filter', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/reports')
      .query({ reportType: 'not-real' })
      .set(authHeader(adminToken));

    expect(res.status).toBe(400);
  });

  it('retrieves a report by ID with the full summary', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const createRes = await generateReport(adminToken);
    const reportId = createRes.body.data.report.reportId;
    const request = await getRequestAgent();

    const res = await request.get(`/api/v1/admin/reports/${reportId}`).set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.report.summary.rows).toBeInstanceOf(Array);
  });

  it('returns 404 for a nonexistent reportId', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/reports/RPT-999999').set(authHeader(adminToken));

    expect(res.status).toBe(404);
  });

  it('rejects a malformed reportId', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/reports/not-a-valid-id').set(authHeader(adminToken));

    expect(res.status).toBe(400);
  });
});

describe('System Reports - Export', () => {
  it('exports a JSON report', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const createRes = await generateReport(adminToken);
    const reportId = createRes.body.data.report.reportId;
    const request = await getRequestAgent();

    const res = await request.get(`/api/v1/admin/reports/${reportId}/export`).set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.report.reportId).toBe(reportId);
  });

  it('exports a CSV report with the correct content type and filename', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    // The generate endpoint itself streams CSV bytes (not a JSON envelope)
    // when format=csv, so the report is generated as JSON first and its
    // format is irrelevant to /export - /export re-derives the CSV output
    // from report.format regardless of how it was requested at generation.
    // Here we instead generate with format=csv via the list endpoint to
    // locate the resulting report's business ID.
    await request
      .post('/api/v1/admin/reports/generate')
      .set(authHeader(adminToken))
      .send({ reportType: 'review_summary', format: 'csv' });

    const listRes = await request
      .get('/api/v1/admin/reports')
      .query({ format: 'csv', reportType: 'review_summary' })
      .set(authHeader(adminToken));
    const csvReportId = listRes.body.data.items[0].reportId;

    const res = await request.get(`/api/v1/admin/reports/${csvReportId}/export`).set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/csv/);
    expect(res.headers['content-disposition']).toMatch(/attachment/);
  });

  it('returns 404 when exporting a nonexistent reportId', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/reports/RPT-999999/export').set(authHeader(adminToken));

    expect(res.status).toBe(404);
  });

  it('returns 403 when a non-admin attempts to export a report', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const createRes = await generateReport(adminToken);
    const reportId = createRes.body.data.report.reportId;

    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.get(`/api/v1/admin/reports/${reportId}/export`).set(authHeader(owner.accessToken));

    expect(res.status).toBe(403);
  });
});
