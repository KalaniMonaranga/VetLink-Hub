import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerApprovedProvider, setupFullWeekProviderAvailability } from '../helpers/authTestHelper.js';
import { buildServiceListingPayload } from '../helpers/factoryHelper.js';

const GAMPAHA = { latitude: 7.0873, longitude: 79.9933 };
const NEAR_GAMPAHA = [79.9933, 7.0873];

const setLocation = async (accessToken, coordinates, extra = {}) => {
  const request = await getRequestAgent();
  await request
    .patch('/api/v1/providers/me')
    .set(authHeader(accessToken))
    .send({ location: { type: 'Point', coordinates }, ...extra });
};

const createAndPublishListing = async (accessToken, overrides = {}) => {
  const request = await getRequestAgent();
  const createRes = await request
    .post('/api/v1/provider/services')
    .set(authHeader(accessToken))
    .send(buildServiceListingPayload(overrides));
  const serviceListingId = createRes.body.data.listing.serviceListingId;
  await request.patch(`/api/v1/provider/services/${serviceListingId}/publish`).set(authHeader(accessToken));
  return serviceListingId;
};

describe('Nearby Provider Search - GET /api/v1/providers/nearby', () => {
  it('finds an approved provider with a published listing near the given coordinates', async () => {
    const provider = await registerApprovedProvider();
    await setLocation(provider.accessToken, NEAR_GAMPAHA, { businessName: 'Happy Paws Mobile Grooming' });
    await createAndPublishListing(provider.accessToken);

    const request = await getRequestAgent();
    const res = await request.get('/api/v1/providers/nearby').query({ ...GAMPAHA, radiusKm: 25 });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const found = res.body.data.providers.find((p) => p.providerId === provider.providerId);
    expect(found).toBeDefined();
    expect(found).toMatchObject({
      businessName: 'Happy Paws Mobile Grooming',
      locationVisibility: 'exact',
      verificationStatus: 'approved',
    });
    expect(found.location).toEqual({ type: 'Point', coordinates: NEAR_GAMPAHA });
    expect(typeof found.distanceKm).toBe('number');
    expect(found.serviceListings.length).toBeGreaterThan(0);
  });

  it('is publicly accessible without authentication', async () => {
    const request = await getRequestAgent();
    const res = await request.get('/api/v1/providers/nearby').query(GAMPAHA);
    expect(res.status).toBe(200);
  });

  it('rejects a request with a missing latitude', async () => {
    const request = await getRequestAgent();
    const res = await request.get('/api/v1/providers/nearby').query({ longitude: 79.9933 });
    expect(res.status).toBe(400);
  });

  it('rejects a request with a missing longitude', async () => {
    const request = await getRequestAgent();
    const res = await request.get('/api/v1/providers/nearby').query({ latitude: 7.0873 });
    expect(res.status).toBe(400);
  });

  it('rejects an invalid latitude', async () => {
    const request = await getRequestAgent();
    const res = await request.get('/api/v1/providers/nearby').query({ latitude: 999, longitude: 79.9933 });
    expect(res.status).toBe(400);
  });

  it('rejects an invalid longitude', async () => {
    const request = await getRequestAgent();
    const res = await request.get('/api/v1/providers/nearby').query({ latitude: 7.0873, longitude: 999 });
    expect(res.status).toBe(400);
  });

  it('rejects a radius above the 100km maximum', async () => {
    const request = await getRequestAgent();
    const res = await request.get('/api/v1/providers/nearby').query({ ...GAMPAHA, radiusKm: 101 });
    expect(res.status).toBe(400);
  });

  it('sorts results by ascending distance', async () => {
    const near = await registerApprovedProvider();
    await setLocation(near.accessToken, NEAR_GAMPAHA, { businessName: 'Near Provider' });
    await createAndPublishListing(near.accessToken);

    const farther = await registerApprovedProvider();
    await setLocation(farther.accessToken, [79.98, 7.11], { businessName: 'Farther Provider' });
    await createAndPublishListing(farther.accessToken);

    const request = await getRequestAgent();
    const res = await request.get('/api/v1/providers/nearby').query({ ...GAMPAHA, radiusKm: 50 });

    const ids = res.body.data.providers.map((p) => p.providerId);
    const nearIndex = ids.indexOf(near.providerId);
    const fartherIndex = ids.indexOf(farther.providerId);
    expect(nearIndex).toBeGreaterThanOrEqual(0);
    expect(fartherIndex).toBeGreaterThan(nearIndex);
  });

  it('excludes a provider that is still pending approval', async () => {
    const provider = await registerApprovedProvider();
    await setLocation(provider.accessToken, NEAR_GAMPAHA);
    await createAndPublishListing(provider.accessToken);

    const { Provider } = await import('../../src/modules/providers/provider.model.js');
    await Provider.updateOne({ providerId: provider.providerId }, { verificationStatus: 'pending' });

    const request = await getRequestAgent();
    const res = await request.get('/api/v1/providers/nearby').query({ ...GAMPAHA, radiusKm: 25 });
    expect(res.body.data.providers.find((p) => p.providerId === provider.providerId)).toBeUndefined();
  });

  it('excludes a suspended provider', async () => {
    const provider = await registerApprovedProvider();
    await setLocation(provider.accessToken, NEAR_GAMPAHA);
    await createAndPublishListing(provider.accessToken);

    const { Provider } = await import('../../src/modules/providers/provider.model.js');
    await Provider.updateOne({ providerId: provider.providerId }, { verificationStatus: 'suspended' });

    const request = await getRequestAgent();
    const res = await request.get('/api/v1/providers/nearby').query({ ...GAMPAHA, radiusKm: 25 });
    expect(res.body.data.providers.find((p) => p.providerId === provider.providerId)).toBeUndefined();
  });

  it('excludes a rejected provider', async () => {
    const provider = await registerApprovedProvider();
    await setLocation(provider.accessToken, NEAR_GAMPAHA);
    await createAndPublishListing(provider.accessToken);

    const request = await getRequestAgent();
    const { registerAdminDirectly } = await import('../helpers/authTestHelper.js');
    const { accessToken: adminToken } = await registerAdminDirectly();
    await request
      .patch(`/api/v1/admin/verifications/providers/${provider.providerId}/reject`)
      .set(authHeader(adminToken))
      .send({ rejectionReason: 'Test rejection' });

    const res = await request.get('/api/v1/providers/nearby').query({ ...GAMPAHA, radiusKm: 25 });
    expect(res.body.data.providers.find((p) => p.providerId === provider.providerId)).toBeUndefined();
  });

  it('excludes a provider without coordinates', async () => {
    const provider = await registerApprovedProvider();
    await createAndPublishListing(provider.accessToken);

    const request = await getRequestAgent();
    const res = await request.get('/api/v1/providers/nearby').query({ ...GAMPAHA, radiusKm: 25 });
    expect(res.body.data.providers.find((p) => p.providerId === provider.providerId)).toBeUndefined();
  });

  it('excludes a provider with locationVisibility set to hidden', async () => {
    const provider = await registerApprovedProvider();
    await setLocation(provider.accessToken, NEAR_GAMPAHA, { locationVisibility: 'hidden' });
    await createAndPublishListing(provider.accessToken);

    const request = await getRequestAgent();
    const res = await request.get('/api/v1/providers/nearby').query({ ...GAMPAHA, radiusKm: 25 });
    expect(res.body.data.providers.find((p) => p.providerId === provider.providerId)).toBeUndefined();
  });

  it('rounds coordinates for a provider with approximate location visibility', async () => {
    const provider = await registerApprovedProvider();
    const exactCoordinates = [79.99334521, 7.08732198];
    await setLocation(provider.accessToken, exactCoordinates, { locationVisibility: 'approximate' });
    await createAndPublishListing(provider.accessToken);

    const request = await getRequestAgent();
    const res = await request.get('/api/v1/providers/nearby').query({ ...GAMPAHA, radiusKm: 25 });

    const found = res.body.data.providers.find((p) => p.providerId === provider.providerId);
    expect(found).toBeDefined();
    expect(found.locationVisibility).toBe('approximate');
    expect(found.location.coordinates).not.toEqual(exactCoordinates);
    expect(found.location.coordinates[0]).toBeCloseTo(79.99, 2);
    expect(found.location.coordinates[1]).toBeCloseTo(7.09, 2);
  });

  it('excludes a provider without any active/published service listing', async () => {
    const provider = await registerApprovedProvider();
    await setLocation(provider.accessToken, NEAR_GAMPAHA);

    const request = await getRequestAgent();
    const res = await request.get('/api/v1/providers/nearby').query({ ...GAMPAHA, radiusKm: 25 });
    expect(res.body.data.providers.find((p) => p.providerId === provider.providerId)).toBeUndefined();
  });

  it('filters by service category', async () => {
    const provider = await registerApprovedProvider();
    await setLocation(provider.accessToken, NEAR_GAMPAHA);
    await createAndPublishListing(provider.accessToken, { category: 'boarding' });

    const request = await getRequestAgent();
    const matching = await request
      .get('/api/v1/providers/nearby')
      .query({ ...GAMPAHA, radiusKm: 25, category: 'boarding' });
    const nonMatching = await request
      .get('/api/v1/providers/nearby')
      .query({ ...GAMPAHA, radiusKm: 25, category: 'grooming' });

    expect(matching.body.data.providers.find((p) => p.providerId === provider.providerId)).toBeDefined();
    expect(nonMatching.body.data.providers.find((p) => p.providerId === provider.providerId)).toBeUndefined();
  });

  it('filters by mobile-service availability', async () => {
    const provider = await registerApprovedProvider();
    await setLocation(provider.accessToken, NEAR_GAMPAHA);
    await createAndPublishListing(provider.accessToken, {
      serviceLocation: { atProviderLocation: true, homeVisitAvailable: true, onlineAvailable: false },
    });

    const request = await getRequestAgent();
    const mobileOnly = await request
      .get('/api/v1/providers/nearby')
      .query({ ...GAMPAHA, radiusKm: 25, mobileService: true });

    expect(mobileOnly.body.data.providers.find((p) => p.providerId === provider.providerId)).toBeDefined();
  });

  it('filters by availability when availableOnly is set', async () => {
    const provider = await registerApprovedProvider();
    await setLocation(provider.accessToken, NEAR_GAMPAHA);
    await createAndPublishListing(provider.accessToken);
    await setupFullWeekProviderAvailability(provider.accessToken);

    const request = await getRequestAgent();
    const res = await request
      .get('/api/v1/providers/nearby')
      .query({ ...GAMPAHA, radiusKm: 25, availableOnly: true });

    const found = res.body.data.providers.find((p) => p.providerId === provider.providerId);
    expect(found).toBeDefined();
    expect(found.availabilityStatus).toBe('available');
  });

  it('does not expose the internal MongoDB _id or verification documents', async () => {
    const provider = await registerApprovedProvider();
    await setLocation(provider.accessToken, NEAR_GAMPAHA);
    await createAndPublishListing(provider.accessToken);

    const request = await getRequestAgent();
    const res = await request.get('/api/v1/providers/nearby').query({ ...GAMPAHA, radiusKm: 25 });
    const found = res.body.data.providers.find((p) => p.providerId === provider.providerId);

    expect(found._id).toBeUndefined();
    expect(found.rejectionReason).toBeUndefined();
    expect(found.registrationNumber).toBeUndefined();
    expect(found.phone).toBeUndefined();
  });
});

describe('Public Provider Profile - GET /api/v1/providers/:providerId', () => {
  it('returns an approved provider profile with its published listings', async () => {
    const provider = await registerApprovedProvider();
    await setLocation(provider.accessToken, NEAR_GAMPAHA, { businessName: 'Happy Paws Mobile Grooming' });
    await createAndPublishListing(provider.accessToken);

    const request = await getRequestAgent();
    const res = await request.get(`/api/v1/providers/${provider.providerId}`);

    expect(res.status).toBe(200);
    expect(res.body.data.provider).toMatchObject({
      providerId: provider.providerId,
      businessName: 'Happy Paws Mobile Grooming',
      verificationStatus: 'approved',
    });
    expect(res.body.data.provider.serviceListings.length).toBeGreaterThan(0);
  });

  it('is publicly accessible without authentication', async () => {
    const provider = await registerApprovedProvider();
    await setLocation(provider.accessToken, NEAR_GAMPAHA);

    const request = await getRequestAgent();
    const res = await request.get(`/api/v1/providers/${provider.providerId}`);
    expect(res.status).toBe(200);
  });

  it('returns 404 for a provider with hidden location visibility', async () => {
    const provider = await registerApprovedProvider();
    await setLocation(provider.accessToken, NEAR_GAMPAHA, { locationVisibility: 'hidden' });

    const request = await getRequestAgent();
    const res = await request.get(`/api/v1/providers/${provider.providerId}`);
    expect(res.status).toBe(404);
  });

  it('returns 404 for an unknown providerId', async () => {
    const request = await getRequestAgent();
    const res = await request.get('/api/v1/providers/PRO-999999');
    expect(res.status).toBe(404);
  });

  it('does not interfere with the authenticated GET /providers/me route', async () => {
    const provider = await registerApprovedProvider();
    const request = await getRequestAgent();
    const res = await request.get('/api/v1/providers/me').set(authHeader(provider.accessToken));
    expect(res.status).toBe(200);
    expect(res.body.data.provider.providerId).toBe(provider.providerId);
  });
});
