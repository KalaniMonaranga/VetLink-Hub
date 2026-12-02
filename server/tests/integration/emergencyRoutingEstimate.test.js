import { describe, it, expect, vi } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerOwner } from '../helpers/authTestHelper.js';

const GAMPAHA = { latitude: 7.0873, longitude: 79.9933 };
const NEARBY = { latitude: 7.084, longitude: 79.9696 };

describe('POST /api/v1/emergency-routing/estimate', () => {
  it('returns a valid direct-distance estimate with the standard envelope', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/emergency-routing/estimate')
      .set(authHeader(owner.accessToken))
      .send({ origin: GAMPAHA, destination: NEARBY });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Emergency travel estimate calculated');
    expect(res.body.data).toMatchObject({
      calculationType: 'direct_distance_estimate',
      averageSpeedKmh: 30,
    });
    expect(typeof res.body.data.distanceKm).toBe('number');
    expect(typeof res.body.data.estimatedTravelMinutes).toBe('number');
    expect(res.body.data.disclaimer).toMatch(/actual road distance/i);
  });

  it('computes the correct Haversine distance for a known coordinate pair', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/emergency-routing/estimate')
      .set(authHeader(owner.accessToken))
      .send({ origin: GAMPAHA, destination: NEARBY });

    expect(res.body.data.distanceKm).toBeCloseTo(2.64, 1);
  });

  it('computes ETA as round(distanceKm / averageSpeedKmh * 60) minutes', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/emergency-routing/estimate')
      .set(authHeader(owner.accessToken))
      .send({ origin: GAMPAHA, destination: NEARBY, averageSpeedKmh: 30 });

    const expectedMinutes = Math.max(1, Math.round((res.body.data.distanceKm / 30) * 60));
    expect(res.body.data.estimatedTravelMinutes).toBe(expectedMinutes);
  });

  it('returns zero minutes for a zero-distance route', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/emergency-routing/estimate')
      .set(authHeader(owner.accessToken))
      .send({ origin: GAMPAHA, destination: GAMPAHA });

    expect(res.status).toBe(200);
    expect(res.body.data.distanceKm).toBe(0);
    expect(res.body.data.estimatedTravelMinutes).toBe(0);
  });

  it('rejects a missing origin', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/emergency-routing/estimate')
      .set(authHeader(owner.accessToken))
      .send({ destination: NEARBY });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects a missing destination', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/emergency-routing/estimate')
      .set(authHeader(owner.accessToken))
      .send({ origin: GAMPAHA });

    expect(res.status).toBe(400);
  });

  it('rejects an invalid latitude', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/emergency-routing/estimate')
      .set(authHeader(owner.accessToken))
      .send({ origin: { latitude: 999, longitude: 79.9933 }, destination: NEARBY });

    expect(res.status).toBe(400);
  });

  it('rejects an invalid longitude', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/emergency-routing/estimate')
      .set(authHeader(owner.accessToken))
      .send({ origin: { latitude: 7.0873, longitude: 200 }, destination: NEARBY });

    expect(res.status).toBe(400);
  });

  it('rejects an average speed of zero or less', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/emergency-routing/estimate')
      .set(authHeader(owner.accessToken))
      .send({ origin: GAMPAHA, destination: NEARBY, averageSpeedKmh: 0 });

    expect(res.status).toBe(400);
  });

  it('rejects unauthenticated requests', async () => {
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/emergency-routing/estimate')
      .send({ origin: GAMPAHA, destination: NEARBY });

    expect(res.status).toBe(401);
  });

  it('never calls an external routing/HTTP API to compute the estimate', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const owner = await registerOwner();
    const request = await getRequestAgent();

    await request
      .post('/api/v1/emergency-routing/estimate')
      .set(authHeader(owner.accessToken))
      .send({ origin: GAMPAHA, destination: NEARBY });

    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
