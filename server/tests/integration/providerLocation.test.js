import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerUser } from '../helpers/authTestHelper.js';
import { buildProviderPayload } from '../helpers/factoryHelper.js';

const registerProvider = async (overrides = {}) => {
  const payload = buildProviderPayload(overrides);
  const regRes = await registerUser(payload);
  return { accessToken: regRes.body?.data?.accessToken };
};

describe('Provider profile location', () => {
  it('accepts a valid GeoJSON location on update', async () => {
    const provider = await registerProvider();
    const request = await getRequestAgent();

    const res = await request
      .patch('/api/v1/providers/me')
      .set(authHeader(provider.accessToken))
      .send({ location: { type: 'Point', coordinates: [79.9933, 7.0873] } });

    expect(res.status).toBe(200);
    expect(res.body.data.provider.location).toEqual({
      type: 'Point',
      coordinates: [79.9933, 7.0873],
    });
  });

  it('rejects a longitude outside the valid range', async () => {
    const provider = await registerProvider();
    const request = await getRequestAgent();

    const res = await request
      .patch('/api/v1/providers/me')
      .set(authHeader(provider.accessToken))
      .send({ location: { type: 'Point', coordinates: [200, 7.0873] } });

    expect(res.status).toBe(400);
  });

  it('rejects a latitude outside the valid range', async () => {
    const provider = await registerProvider();
    const request = await getRequestAgent();

    const res = await request
      .patch('/api/v1/providers/me')
      .set(authHeader(provider.accessToken))
      .send({ location: { type: 'Point', coordinates: [79.9933, 999] } });

    expect(res.status).toBe(400);
  });

  it('rejects reversed coordinate count', async () => {
    const provider = await registerProvider();
    const request = await getRequestAgent();

    const res = await request
      .patch('/api/v1/providers/me')
      .set(authHeader(provider.accessToken))
      .send({ location: { type: 'Point', coordinates: [7.0873] } });

    expect(res.status).toBe(400);
  });

  it('rejects a non-Point GeoJSON type', async () => {
    const provider = await registerProvider();
    const request = await getRequestAgent();

    const res = await request
      .patch('/api/v1/providers/me')
      .set(authHeader(provider.accessToken))
      .send({ location: { type: 'Polygon', coordinates: [79.9933, 7.0873] } });

    expect(res.status).toBe(400);
  });

  it('rejects unauthenticated requests', async () => {
    const request = await getRequestAgent();

    const res = await request
      .patch('/api/v1/providers/me')
      .send({ location: { type: 'Point', coordinates: [79.9933, 7.0873] } });

    expect(res.status).toBe(401);
  });
});
