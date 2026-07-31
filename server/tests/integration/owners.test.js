import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerOwner } from '../helpers/authTestHelper.js';

describe('Owner Profile', () => {
  it('auto-creates the owner profile on first GET /me', async () => {
    const { accessToken } = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/owners/me').set(authHeader(accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.owner.ownerId).toMatch(/^OWN-\d{6}$/);
    expect(res.body.data.owner.notificationPreferences.vaccinationReminders).toBe(true);
  });

  it('updates allowed profile fields', async () => {
    const { accessToken } = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .patch('/api/v1/owners/me')
      .set(authHeader(accessToken))
      .send({ address: { city: 'Colombo', district: 'Colombo' } });

    expect(res.status).toBe(200);
    expect(res.body.data.owner.address.city).toBe('Colombo');
  });

  it('rejects an empty update body', async () => {
    const { accessToken } = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.patch('/api/v1/owners/me').set(authHeader(accessToken)).send({});

    expect(res.status).toBe(400);
  });

  it('rejects unauthenticated access', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/owners/me');

    expect(res.status).toBe(401);
  });

  it('rejects a veterinarian from accessing owner profile routes', async () => {
    const { registerApprovedVeterinarian } = await import('../helpers/authTestHelper.js');
    const { accessToken } = await registerApprovedVeterinarian();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/owners/me').set(authHeader(accessToken));

    expect(res.status).toBe(403);
  });
});
