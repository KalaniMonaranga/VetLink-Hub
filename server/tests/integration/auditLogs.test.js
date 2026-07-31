import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerAdminDirectly, registerOwner, registerApprovedVeterinarian } from '../helpers/authTestHelper.js';

/**
 * registerApprovedVeterinarian() itself triggers a real "approve" audit log
 * entry (entityType: veterinarian) via the admin verification flow, so it
 * doubles as a way to generate a genuine audit log row without reaching
 * into the model directly.
 */
const generateApprovalAuditLog = async () => {
  const { adminToken, veterinarianId, userId } = await registerApprovedVeterinarian();
  return { adminToken, veterinarianId, userId };
};

describe('Audit Logs - Access Control', () => {
  it('returns 401 without authentication', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/audit-logs');

    expect(res.status).toBe(401);
  });

  it('returns 403 for a non-admin (owner)', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/audit-logs').set(authHeader(owner.accessToken));

    expect(res.status).toBe(403);
  });
});

describe('Audit Logs - Listing', () => {
  it('lists audit logs with pagination metadata', async () => {
    await generateApprovalAuditLog();
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/audit-logs').set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.items).toBeInstanceOf(Array);
    expect(res.body.data.pagination.page).toBe(1);
    expect(res.body.data.items.length).toBeGreaterThan(0);
  });

  it('filters audit logs by action', async () => {
    await generateApprovalAuditLog();
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/audit-logs')
      .query({ action: 'approve' })
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.items.every((log) => log.action === 'approve')).toBe(true);
  });

  it('filters audit logs by entityType', async () => {
    await generateApprovalAuditLog();
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/audit-logs')
      .query({ entityType: 'veterinarian' })
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.items.every((log) => log.entityType === 'veterinarian')).toBe(true);
  });

  it('rejects an invalid action filter value', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/audit-logs')
      .query({ action: 'not-a-real-action' })
      .set(authHeader(adminToken));

    expect(res.status).toBe(400);
  });

  it('rejects an invalid entityType filter value', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/audit-logs')
      .query({ entityType: 'not-a-real-entity' })
      .set(authHeader(adminToken));

    expect(res.status).toBe(400);
  });

  it('rejects a limit above the maximum', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/audit-logs').query({ limit: 500 }).set(authHeader(adminToken));

    expect(res.status).toBe(400);
  });

  it('rejects a non-positive page number', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/audit-logs').query({ page: 0 }).set(authHeader(adminToken));

    expect(res.status).toBe(400);
  });

  it('sorts oldest first when sortOrder=oldest', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    await generateApprovalAuditLog();
    await generateApprovalAuditLog();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/audit-logs')
      .query({ sortOrder: 'oldest' })
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    const timestamps = res.body.data.items.map((log) => new Date(log.createdAt).getTime());
    const sorted = [...timestamps].sort((a, b) => a - b);
    expect(timestamps).toEqual(sorted);
  });
});

describe('Audit Logs - Detail, Entity, and Actor Views', () => {
  it('retrieves a single audit log by its business ID', async () => {
    await generateApprovalAuditLog();
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const listRes = await request.get('/api/v1/admin/audit-logs').set(authHeader(adminToken));
    const auditLogId = listRes.body.data.items[0].auditLogId;

    const res = await request.get(`/api/v1/admin/audit-logs/${auditLogId}`).set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.auditLog.auditLogId).toBe(auditLogId);
  });

  it('returns 404 for a nonexistent auditLogId', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/audit-logs/AUD-999999').set(authHeader(adminToken));

    expect(res.status).toBe(404);
  });

  it('rejects a malformed auditLogId', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/audit-logs/not-a-valid-id').set(authHeader(adminToken));

    expect(res.status).toBe(400);
  });

  it('lists audit logs for a specific entity', async () => {
    const { veterinarianId } = await generateApprovalAuditLog();
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/admin/audit-logs/entity/veterinarian/${veterinarianId}`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.items.every((log) => log.entityId === veterinarianId)).toBe(true);
    expect(res.body.data.items.length).toBeGreaterThan(0);
  });

  it('rejects an invalid entityType path param', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/audit-logs/entity/not-a-real-type/SOME-ID')
      .set(authHeader(adminToken));

    expect(res.status).toBe(400);
  });

  it('lists audit logs for the specific admin who performed the action', async () => {
    const { adminToken } = await generateApprovalAuditLog();
    const request = await getRequestAgent();

    // Decode the admin's own user id from /auth/me rather than threading it
    // through the helper, since registerApprovedVeterinarian() only returns
    // the adminToken.
    const meRes = await request.get('/api/v1/auth/me').set(authHeader(adminToken));
    const actorUserId = meRes.body.data.user._id;

    const res = await request.get(`/api/v1/admin/audit-logs/actor/${actorUserId}`).set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.items.length).toBeGreaterThan(0);
  });

  it('rejects a malformed actor userId', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/audit-logs/actor/not-an-object-id').set(authHeader(adminToken));

    expect(res.status).toBe(400);
  });
});
