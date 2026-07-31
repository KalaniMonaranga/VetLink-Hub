import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import {
  registerAdminDirectly,
  registerOwner,
  registerUser,
  registerApprovedVeterinarian,
  registerApprovedProvider,
} from '../helpers/authTestHelper.js';
import { buildVeterinarianPayload, buildProviderPayload, buildVeterinarianProfilePayload } from '../helpers/factoryHelper.js';

const submitPendingVeterinarian = async (overrides = {}) => {
  const request = await getRequestAgent();
  const payload = buildVeterinarianPayload(overrides);
  const regRes = await registerUser(payload);
  const accessToken = regRes.body?.data?.accessToken;

  const profilePayload = buildVeterinarianProfilePayload();
  await request.patch('/api/v1/veterinarians/me').set(authHeader(accessToken)).send(profilePayload);
  await request.post('/api/v1/veterinarians/me/submit').set(authHeader(accessToken));

  const meRes = await request.get('/api/v1/veterinarians/me').set(authHeader(accessToken));
  const veterinarianId = meRes.body?.data?.veterinarian?.veterinarianId;

  return { accessToken, veterinarianId, payload };
};

const submitPendingProvider = async (overrides = {}) => {
  const request = await getRequestAgent();
  const payload = buildProviderPayload(overrides);
  const regRes = await registerUser(payload);
  const accessToken = regRes.body?.data?.accessToken;

  await request
    .patch('/api/v1/providers/me')
    .set(authHeader(accessToken))
    .send({ businessName: 'Pending Business', providerType: 'grooming', phone: '0770000000' });
  await request.post('/api/v1/providers/me/submit').set(authHeader(accessToken));

  const meRes = await request.get('/api/v1/providers/me').set(authHeader(accessToken));
  const providerId = meRes.body?.data?.provider?.providerId;

  return { accessToken, providerId, payload };
};

describe('Admin Verifications - Veterinarians', () => {
  it('lists pending veterinarians for an admin', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { veterinarianId } = await submitPendingVeterinarian();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/verifications/veterinarians/pending')
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.veterinarians.some((v) => v.veterinarianId === veterinarianId)).toBe(true);
  });

  it('retrieves a single veterinarian profile by business ID', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { veterinarianId } = await submitPendingVeterinarian();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/admin/verifications/veterinarians/${veterinarianId}`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.veterinarian.veterinarianId).toBe(veterinarianId);
  });

  it('returns 404 for a nonexistent veterinarian business ID', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/verifications/veterinarians/VET-999999')
      .set(authHeader(adminToken));

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('approves a pending veterinarian and activates the linked user account', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { veterinarianId, accessToken: vetToken } = await submitPendingVeterinarian();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/verifications/veterinarians/${veterinarianId}/approve`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.veterinarian.verificationStatus).toBe('approved');

    const meRes = await request.get('/api/v1/auth/me').set(authHeader(vetToken));
    expect(meRes.body.data.user.accountStatus).toBe('active');
  });

  it('rejects a pending veterinarian with a reason and sets rejected account status', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { veterinarianId, accessToken: vetToken } = await submitPendingVeterinarian();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/verifications/veterinarians/${veterinarianId}/reject`)
      .set(authHeader(adminToken))
      .send({ rejectionReason: 'Doctor registration number could not be verified' });

    expect(res.status).toBe(200);
    expect(res.body.data.veterinarian.verificationStatus).toBe('rejected');
    expect(res.body.data.veterinarian.rejectionReason).toMatch(/could not be verified/);

    // A rejected account is blocked at the auth layer with 403, not 401 - it
    // is a recognized-but-inactive account rather than an invalid token.
    const meRes = await request.get('/api/v1/auth/me').set(authHeader(vetToken));
    expect(meRes.status).toBe(403);
  });

  it('rejects rejection requests missing a rejection reason', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { veterinarianId } = await submitPendingVeterinarian();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/verifications/veterinarians/${veterinarianId}/reject`)
      .set(authHeader(adminToken))
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects rejection requests with a blank/whitespace-only reason', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { veterinarianId } = await submitPendingVeterinarian();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/verifications/veterinarians/${veterinarianId}/reject`)
      .set(authHeader(adminToken))
      .send({ rejectionReason: '   ' });

    expect(res.status).toBe(400);
  });

  it('suspends a previously approved veterinarian', async () => {
    const { adminToken, veterinarianId } = await registerApprovedVeterinarian();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/verifications/veterinarians/${veterinarianId}/suspend`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.veterinarian.verificationStatus).toBe('suspended');
  });

  it('allows re-approving an already-approved veterinarian (idempotent decision)', async () => {
    const { adminToken, veterinarianId } = await registerApprovedVeterinarian();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/verifications/veterinarians/${veterinarianId}/approve`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.veterinarian.verificationStatus).toBe('approved');
  });

  it('returns 401 when no token is provided', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/verifications/veterinarians/pending');

    expect(res.status).toBe(401);
  });

  it('returns 403 when a non-admin (owner) attempts to list pending veterinarians', async () => {
    const { accessToken } = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/verifications/veterinarians/pending')
      .set(authHeader(accessToken));

    expect(res.status).toBe(403);
  });

  it('returns 403 when a veterinarian attempts to approve another veterinarian', async () => {
    const { accessToken } = await registerApprovedVeterinarian();
    const { veterinarianId } = await submitPendingVeterinarian();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/verifications/veterinarians/${veterinarianId}/approve`)
      .set(authHeader(accessToken));

    expect(res.status).toBe(403);
  });
});

describe('Admin Verifications - Providers', () => {
  it('lists pending providers for an admin', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { providerId } = await submitPendingProvider();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/verifications/providers/pending')
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.providers.some((p) => p.providerId === providerId)).toBe(true);
  });

  it('retrieves a single provider profile by business ID', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { providerId } = await submitPendingProvider();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/admin/verifications/providers/${providerId}`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.provider.providerId).toBe(providerId);
  });

  it('returns 404 for a nonexistent provider business ID', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/verifications/providers/PRO-999999')
      .set(authHeader(adminToken));

    expect(res.status).toBe(404);
  });

  it('approves a pending provider and activates the linked user account', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { providerId, accessToken: providerToken } = await submitPendingProvider();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/verifications/providers/${providerId}/approve`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.provider.verificationStatus).toBe('approved');

    const meRes = await request.get('/api/v1/auth/me').set(authHeader(providerToken));
    expect(meRes.body.data.user.accountStatus).toBe('active');
  });

  it('rejects a pending provider with a reason', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { providerId } = await submitPendingProvider();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/verifications/providers/${providerId}/reject`)
      .set(authHeader(adminToken))
      .send({ rejectionReason: 'Business registration number invalid' });

    expect(res.status).toBe(200);
    expect(res.body.data.provider.verificationStatus).toBe('rejected');
  });

  it('rejects rejection requests missing a rejection reason', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { providerId } = await submitPendingProvider();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/verifications/providers/${providerId}/reject`)
      .set(authHeader(adminToken))
      .send({});

    expect(res.status).toBe(400);
  });

  it('suspends a previously approved provider', async () => {
    const { adminToken, providerId } = await registerApprovedProvider();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/verifications/providers/${providerId}/suspend`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.provider.verificationStatus).toBe('suspended');
  });

  it('returns 403 when a non-admin (owner) attempts to approve a provider', async () => {
    const { accessToken } = await registerOwner();
    const { providerId } = await submitPendingProvider();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/verifications/providers/${providerId}/approve`)
      .set(authHeader(accessToken));

    expect(res.status).toBe(403);
  });

  it('returns 401 when no token is provided for provider approval', async () => {
    const { providerId } = await submitPendingProvider();
    const request = await getRequestAgent();

    const res = await request.patch(`/api/v1/admin/verifications/providers/${providerId}/approve`);

    expect(res.status).toBe(401);
  });
});
