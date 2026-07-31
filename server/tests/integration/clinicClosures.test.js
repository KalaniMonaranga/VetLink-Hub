import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerApprovedClinicWithManager, registerOwner } from '../helpers/authTestHelper.js';

const buildClosurePayload = (overrides = {}) => {
  const start = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  return {
    startAt: start.toISOString(),
    endAt: end.toISOString(),
    reason: 'Public holiday',
    ...overrides,
  };
};

describe('Clinic Closures - Create', () => {
  it('lets a clinic manager create a closure', async () => {
    const { vet, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/clinics/${clinicId}/closures`)
      .set(authHeader(vet.accessToken))
      .send(buildClosurePayload());

    expect(res.status).toBe(201);
    expect(res.body.data.closure.closureId).toMatch(/^CLS-\d{6}$/);
    expect(res.body.data.closure.isActive).toBe(true);
    expect(res.body.data.affectedAppointments).toEqual([]);
  });

  it('rejects creation with endAt before startAt', async () => {
    const { vet, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();
    const start = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    const end = new Date(start.getTime() - 60 * 60 * 1000);

    const res = await request
      .post(`/api/v1/clinics/${clinicId}/closures`)
      .set(authHeader(vet.accessToken))
      .send(buildClosurePayload({ startAt: start.toISOString(), endAt: end.toISOString() }));

    expect(res.status).toBe(400);
  });

  it('rejects creation with a missing startAt', async () => {
    const { vet, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/clinics/${clinicId}/closures`)
      .set(authHeader(vet.accessToken))
      .send(buildClosurePayload({ startAt: undefined }));

    expect(res.status).toBe(400);
  });

  it('rejects an overlapping closure for the same clinic', async () => {
    const { vet, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();
    const payload = buildClosurePayload();

    await request
      .post(`/api/v1/clinics/${clinicId}/closures`)
      .set(authHeader(vet.accessToken))
      .send(payload);

    const res = await request
      .post(`/api/v1/clinics/${clinicId}/closures`)
      .set(authHeader(vet.accessToken))
      .send(payload);

    expect(res.status).toBe(409);
  });

  it('returns 403 when a non-staff veterinarian attempts to create a closure', async () => {
    const { clinicId } = await registerApprovedClinicWithManager();
    const { registerApprovedVeterinarian } = await import('../helpers/authTestHelper.js');
    const otherVet = await registerApprovedVeterinarian();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/clinics/${clinicId}/closures`)
      .set(authHeader(otherVet.accessToken))
      .send(buildClosurePayload());

    expect(res.status).toBe(403);
  });

  it('returns 403 when an owner attempts to create a closure', async () => {
    const { clinicId } = await registerApprovedClinicWithManager();
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/clinics/${clinicId}/closures`)
      .set(authHeader(owner.accessToken))
      .send(buildClosurePayload());

    expect(res.status).toBe(403);
  });
});

describe('Clinic Closures - List', () => {
  it('lists closures for a clinic', async () => {
    const { vet, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    await request
      .post(`/api/v1/clinics/${clinicId}/closures`)
      .set(authHeader(vet.accessToken))
      .send(buildClosurePayload());

    const res = await request
      .get(`/api/v1/clinics/${clinicId}/closures`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.closures).toHaveLength(1);
  });
});

describe('Clinic Closures - Update', () => {
  it('updates a closure reason', async () => {
    const { vet, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    const createRes = await request
      .post(`/api/v1/clinics/${clinicId}/closures`)
      .set(authHeader(vet.accessToken))
      .send(buildClosurePayload());
    const closureId = createRes.body.data.closure.closureId;

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/closures/${closureId}`)
      .set(authHeader(vet.accessToken))
      .send({ reason: 'Updated reason' });

    expect(res.status).toBe(200);
    expect(res.body.data.closure.reason).toBe('Updated reason');
  });

  it('rejects an update with an empty body', async () => {
    const { vet, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    const createRes = await request
      .post(`/api/v1/clinics/${clinicId}/closures`)
      .set(authHeader(vet.accessToken))
      .send(buildClosurePayload());
    const closureId = createRes.body.data.closure.closureId;

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/closures/${closureId}`)
      .set(authHeader(vet.accessToken))
      .send({});

    expect(res.status).toBe(400);
  });

  it('rejects an update attempting to modify protected fields', async () => {
    const { vet, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    const createRes = await request
      .post(`/api/v1/clinics/${clinicId}/closures`)
      .set(authHeader(vet.accessToken))
      .send(buildClosurePayload());
    const closureId = createRes.body.data.closure.closureId;

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/closures/${closureId}`)
      .set(authHeader(vet.accessToken))
      .send({ isActive: false });

    expect(res.status).toBe(403);
  });

  it('returns 404 for a nonexistent closureId', async () => {
    const { vet, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}/closures/CLS-999999`)
      .set(authHeader(vet.accessToken))
      .send({ reason: 'x' });

    expect(res.status).toBe(404);
  });
});

describe('Clinic Closures - Deactivate', () => {
  it('deactivates a closure', async () => {
    const { vet, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    const createRes = await request
      .post(`/api/v1/clinics/${clinicId}/closures`)
      .set(authHeader(vet.accessToken))
      .send(buildClosurePayload());
    const closureId = createRes.body.data.closure.closureId;

    const res = await request
      .delete(`/api/v1/clinics/${clinicId}/closures/${closureId}`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.closure.isActive).toBe(false);
  });

  it('returns 404 when deactivating a nonexistent closureId', async () => {
    const { vet, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    const res = await request
      .delete(`/api/v1/clinics/${clinicId}/closures/CLS-999999`)
      .set(authHeader(vet.accessToken));

    expect(res.status).toBe(404);
  });
});
