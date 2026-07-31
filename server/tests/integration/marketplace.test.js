import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import {
  registerOwner,
  registerApprovedProvider,
  setupFullWeekProviderAvailability,
} from '../helpers/authTestHelper.js';
import { buildPetPayload, buildServiceListingPayload, buildServiceBookingPayload } from '../helpers/factoryHelper.js';

const createPetForOwner = async (ownerToken, overrides = {}) => {
  const request = await getRequestAgent();
  const res = await request.post('/api/v1/pets').set(authHeader(ownerToken)).send(buildPetPayload(overrides));
  return res.body.data.pet;
};

const createListing = async (providerToken, overrides = {}) => {
  const request = await getRequestAgent();
  return request
    .post('/api/v1/provider/services')
    .set(authHeader(providerToken))
    .send(buildServiceListingPayload(overrides));
};

const createPublishedListing = async (providerToken, overrides = {}) => {
  const request = await getRequestAgent();
  const createRes = await createListing(providerToken, overrides);
  const serviceListingId = createRes.body.data.listing.serviceListingId;
  await request.patch(`/api/v1/provider/services/${serviceListingId}/publish`).set(authHeader(providerToken));
  return { serviceListingId, listing: createRes.body.data.listing };
};

describe('Marketplace - Service Listings', () => {
  it('creates a draft service listing with a business ID', async () => {
    const provider = await registerApprovedProvider();

    const res = await createListing(provider.accessToken);

    expect(res.status).toBe(201);
    expect(res.body.data.listing.serviceListingId).toMatch(/^SRV-\d{6}$/);
    expect(res.body.data.listing.status).toBe('draft');
  });

  it('rejects creation with an invalid category', async () => {
    const provider = await registerApprovedProvider();

    const res = await createListing(provider.accessToken, { category: 'not-a-category' });

    expect(res.status).toBe(400);
  });

  it('returns 401 without authentication', async () => {
    const request = await getRequestAgent();

    const res = await request.post('/api/v1/provider/services').send(buildServiceListingPayload());

    expect(res.status).toBe(401);
  });

  it('returns 403 when an owner attempts to create a service listing', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/provider/services')
      .set(authHeader(owner.accessToken))
      .send(buildServiceListingPayload());

    expect(res.status).toBe(403);
  });

  it('publishes a complete draft listing', async () => {
    const provider = await registerApprovedProvider();
    const createRes = await createListing(provider.accessToken);
    const serviceListingId = createRes.body.data.listing.serviceListingId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/provider/services/${serviceListingId}/publish`)
      .set(authHeader(provider.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.listing.status).toBe('published');
    expect(res.body.data.listing.publishedAt).toBeTypeOf('string');
  });

  it('rejects publishing an incomplete listing', async () => {
    const provider = await registerApprovedProvider();
    const createRes = await createListing(provider.accessToken, { description: undefined });
    const serviceListingId = createRes.body.data.listing.serviceListingId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/provider/services/${serviceListingId}/publish`)
      .set(authHeader(provider.accessToken));

    expect(res.status).toBe(400);
  });

  it('pauses a published listing and rejects pausing a draft', async () => {
    const provider = await registerApprovedProvider();
    const { serviceListingId } = await createPublishedListing(provider.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/provider/services/${serviceListingId}/pause`)
      .set(authHeader(provider.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.listing.status).toBe('paused');

    const secondPause = await request
      .patch(`/api/v1/provider/services/${serviceListingId}/pause`)
      .set(authHeader(provider.accessToken));
    expect(secondPause.status).toBe(400);
  });

  it('reactivates a paused listing', async () => {
    const provider = await registerApprovedProvider();
    const { serviceListingId } = await createPublishedListing(provider.accessToken);
    const request = await getRequestAgent();

    await request.patch(`/api/v1/provider/services/${serviceListingId}/pause`).set(authHeader(provider.accessToken));

    const res = await request
      .patch(`/api/v1/provider/services/${serviceListingId}/reactivate`)
      .set(authHeader(provider.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.listing.status).toBe('published');
  });

  it('rejects direct modification of protected fields', async () => {
    const provider = await registerApprovedProvider();
    const createRes = await createListing(provider.accessToken);
    const serviceListingId = createRes.body.data.listing.serviceListingId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/provider/services/${serviceListingId}`)
      .set(authHeader(provider.accessToken))
      .send({ status: 'published' });

    expect(res.status).toBe(403);
  });

  it('soft-deletes (deactivates) a listing and excludes it from listMine results status', async () => {
    const provider = await registerApprovedProvider();
    const createRes = await createListing(provider.accessToken);
    const serviceListingId = createRes.body.data.listing.serviceListingId;
    const request = await getRequestAgent();

    const deleteRes = await request
      .delete(`/api/v1/provider/services/${serviceListingId}`)
      .set(authHeader(provider.accessToken));
    expect(deleteRes.status).toBe(200);

    const getRes = await request
      .get(`/api/v1/provider/services/${serviceListingId}`)
      .set(authHeader(provider.accessToken));
    expect(getRes.body.data.listing.isActive).toBe(false);
  });

  it('returns 404 (not general leak) when a provider requests another provider\'s listing', async () => {
    const provider1 = await registerApprovedProvider();
    const provider2 = await registerApprovedProvider();
    const createRes = await createListing(provider1.accessToken);
    const serviceListingId = createRes.body.data.listing.serviceListingId;
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/provider/services/${serviceListingId}`)
      .set(authHeader(provider2.accessToken));

    expect(res.status).toBe(404);
  });

  it('finds a published listing via the public marketplace search', async () => {
    const provider = await registerApprovedProvider();
    const { serviceListingId } = await createPublishedListing(provider.accessToken);
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/marketplace/services');

    expect(res.status).toBe(200);
    expect(res.body.data.listings.some((l) => l.serviceListingId === serviceListingId)).toBe(true);
  });

  it('excludes draft listings from public marketplace search', async () => {
    const provider = await registerApprovedProvider();
    const createRes = await createListing(provider.accessToken);
    const serviceListingId = createRes.body.data.listing.serviceListingId;
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/marketplace/services');

    expect(res.status).toBe(200);
    expect(res.body.data.listings.some((l) => l.serviceListingId === serviceListingId)).toBe(false);
  });

  it('returns a published listing by ID on the public endpoint', async () => {
    const provider = await registerApprovedProvider();
    const { serviceListingId } = await createPublishedListing(provider.accessToken);
    const request = await getRequestAgent();

    const res = await request.get(`/api/v1/marketplace/services/${serviceListingId}`);

    expect(res.status).toBe(200);
    expect(res.body.data.listing.serviceListingId).toBe(serviceListingId);
  });

  it('returns 404 for a draft listing on the public endpoint', async () => {
    const provider = await registerApprovedProvider();
    const createRes = await createListing(provider.accessToken);
    const serviceListingId = createRes.body.data.listing.serviceListingId;
    const request = await getRequestAgent();

    const res = await request.get(`/api/v1/marketplace/services/${serviceListingId}`);

    expect(res.status).toBe(404);
  });
});

describe('Marketplace - Service Bookings', () => {
  const setupPublishedListing = async (listingOverrides = {}) => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const provider = await registerApprovedProvider();
    await setupFullWeekProviderAvailability(provider.accessToken);
    const { serviceListingId } = await createPublishedListing(provider.accessToken, listingOverrides);

    return { owner, pet, provider, serviceListingId };
  };

  const createBooking = async (ownerToken, petId, overrides = {}) => {
    const request = await getRequestAgent();
    return request
      .post(`/api/v1/pets/${petId}/service-bookings`)
      .set(authHeader(ownerToken))
      .send(buildServiceBookingPayload(overrides));
  };

  it('creates a service booking against a published listing', async () => {
    const { owner, pet, serviceListingId } = await setupPublishedListing();

    const res = await createBooking(owner.accessToken, pet.petId, { serviceListingId });

    expect(res.status).toBe(201);
    expect(res.body.data.booking.serviceBookingId).toMatch(/^SBK-\d{6}$/);
    expect(res.body.data.booking.status).toBe('requested');
  });

  it('rejects booking a nonexistent/unpublished serviceListingId', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);

    const res = await createBooking(owner.accessToken, pet.petId, { serviceListingId: 'SRV-999999' });

    expect(res.status).toBe(404);
  });

  it('rejects a client-supplied requestedEnd as a protected field', async () => {
    const { owner, pet, serviceListingId } = await setupPublishedListing();
    const start = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 60 * 60 * 1000);

    const res = await createBooking(owner.accessToken, pet.petId, {
      serviceListingId,
      requestedStart: start.toISOString(),
      requestedEnd: end.toISOString(),
    });

    expect(res.status).toBe(403);
  });

  it('derives requestedEnd from the listing durationMinutes server-side', async () => {
    const { owner, pet, serviceListingId } = await setupPublishedListing({ durationMinutes: 45 });

    const res = await createBooking(owner.accessToken, pet.petId, { serviceListingId });

    expect(res.status).toBe(201);
    const start = new Date(res.body.data.booking.requestedStart);
    const end = new Date(res.body.data.booking.requestedEnd);
    expect((end.getTime() - start.getTime()) / 60000).toBe(45);
  });

  it('rejects a booking outside the provider\'s configured availability', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const provider = await registerApprovedProvider();
    // Deliberately do not configure availability — provider defaults to
    // all days disabled.
    const { serviceListingId } = await createPublishedListing(provider.accessToken);

    const res = await createBooking(owner.accessToken, pet.petId, { serviceListingId });

    expect(res.status).toBe(400);
  });

  it('rejects an overlapping booking with a different start time on the same listing', async () => {
    const { owner, pet, serviceListingId } = await setupPublishedListing({ durationMinutes: 60 });
    const start = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    start.setUTCHours(10, 0, 0, 0);

    const firstRes = await createBooking(owner.accessToken, pet.petId, {
      serviceListingId,
      requestedStart: start.toISOString(),
    });
    expect(firstRes.status).toBe(201);

    const overlappingStart = new Date(start.getTime() + 30 * 60 * 1000);
    const secondRes = await createBooking(owner.accessToken, pet.petId, {
      serviceListingId,
      requestedStart: overlappingStart.toISOString(),
    });

    expect(secondRes.status).toBe(409);
  });

  it('rejects an overlapping booking across the same provider\'s different listings', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const provider = await registerApprovedProvider();
    await setupFullWeekProviderAvailability(provider.accessToken);
    const { serviceListingId: listingA } = await createPublishedListing(provider.accessToken, { durationMinutes: 60 });
    const { serviceListingId: listingB } = await createPublishedListing(provider.accessToken, { durationMinutes: 60 });

    const start = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    start.setUTCHours(10, 0, 0, 0);

    const firstRes = await createBooking(owner.accessToken, pet.petId, {
      serviceListingId: listingA,
      requestedStart: start.toISOString(),
    });
    expect(firstRes.status).toBe(201);

    const overlappingStart = new Date(start.getTime() + 30 * 60 * 1000);
    const secondRes = await createBooking(owner.accessToken, pet.petId, {
      serviceListingId: listingB,
      requestedStart: overlappingStart.toISOString(),
    });

    expect(secondRes.status).toBe(409);
  });

  it('allows a booking immediately after another (back-to-back, non-overlapping)', async () => {
    const { owner, pet, serviceListingId } = await setupPublishedListing({ durationMinutes: 60 });
    // Pinned to a fixed mid-day hour (not derived from "now") so this never
    // drifts close to the provider's 00:00-23:50 availability boundary
    // depending on what time of day the suite happens to run.
    const start = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    start.setUTCHours(10, 0, 0, 0);

    const firstRes = await createBooking(owner.accessToken, pet.petId, {
      serviceListingId,
      requestedStart: start.toISOString(),
    });
    expect(firstRes.status).toBe(201);

    const backToBackStart = new Date(start.getTime() + 60 * 60 * 1000);
    const secondRes = await createBooking(owner.accessToken, pet.petId, {
      serviceListingId,
      requestedStart: backToBackStart.toISOString(),
    });

    expect(secondRes.status).toBe(201);
  });

  it('rejects booking a service that does not support the pet species', async () => {
    const { owner, pet, serviceListingId } = await setupPublishedListing({ supportedSpecies: ['bird'] });

    const res = await createBooking(owner.accessToken, pet.petId, { serviceListingId });

    expect(res.status).toBe(400);
  });

  it('returns 401 without authentication', async () => {
    const { pet, serviceListingId } = await setupPublishedListing();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/service-bookings`)
      .send(buildServiceBookingPayload({ serviceListingId }));

    expect(res.status).toBe(401);
  });

  it('returns 404 (not 403) when an owner requests another owner\'s booking', async () => {
    const { owner, pet, serviceListingId } = await setupPublishedListing();
    const createRes = await createBooking(owner.accessToken, pet.petId, { serviceListingId });
    const serviceBookingId = createRes.body.data.booking.serviceBookingId;

    const otherOwner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/service-bookings/${serviceBookingId}`)
      .set(authHeader(otherOwner.accessToken));

    expect(res.status).toBe(404);
  });

  it('lets the provider list and accept a booking', async () => {
    const { owner, pet, provider, serviceListingId } = await setupPublishedListing();
    const createRes = await createBooking(owner.accessToken, pet.petId, { serviceListingId });
    const serviceBookingId = createRes.body.data.booking.serviceBookingId;
    const request = await getRequestAgent();

    const listRes = await request.get('/api/v1/provider/service-bookings').set(authHeader(provider.accessToken));
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.bookings.map((b) => b.serviceBookingId)).toContain(serviceBookingId);

    const acceptRes = await request
      .patch(`/api/v1/provider/service-bookings/${serviceBookingId}/accept`)
      .set(authHeader(provider.accessToken));
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.booking.status).toBe('accepted');
  });

  it('rejects a booking with a reason', async () => {
    const { owner, pet, provider, serviceListingId } = await setupPublishedListing();
    const createRes = await createBooking(owner.accessToken, pet.petId, { serviceListingId });
    const serviceBookingId = createRes.body.data.booking.serviceBookingId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/provider/service-bookings/${serviceBookingId}/reject`)
      .set(authHeader(provider.accessToken))
      .send({ rejectionReason: 'Fully booked' });

    expect(res.status).toBe(200);
    expect(res.body.data.booking.status).toBe('rejected');
  });

  it('rejects an invalid transition: starting a booking that was never accepted', async () => {
    const { owner, pet, provider, serviceListingId } = await setupPublishedListing();
    const createRes = await createBooking(owner.accessToken, pet.petId, { serviceListingId });
    const serviceBookingId = createRes.body.data.booking.serviceBookingId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/provider/service-bookings/${serviceBookingId}/start`)
      .set(authHeader(provider.accessToken));

    expect(res.status).toBe(400);
  });

  it('progresses an accepted booking through start and complete', async () => {
    const { owner, pet, provider, serviceListingId } = await setupPublishedListing();
    const createRes = await createBooking(owner.accessToken, pet.petId, { serviceListingId });
    const serviceBookingId = createRes.body.data.booking.serviceBookingId;
    const request = await getRequestAgent();

    await request
      .patch(`/api/v1/provider/service-bookings/${serviceBookingId}/accept`)
      .set(authHeader(provider.accessToken));

    const startRes = await request
      .patch(`/api/v1/provider/service-bookings/${serviceBookingId}/start`)
      .set(authHeader(provider.accessToken));
    expect(startRes.status).toBe(200);
    expect(startRes.body.data.booking.status).toBe('in_progress');

    const completeRes = await request
      .patch(`/api/v1/provider/service-bookings/${serviceBookingId}/complete`)
      .set(authHeader(provider.accessToken));
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.booking.status).toBe('completed');
  });

  it('cancels a requested booking as the owner with a reason', async () => {
    const { owner, pet, serviceListingId } = await setupPublishedListing();
    const createRes = await createBooking(owner.accessToken, pet.petId, { serviceListingId });
    const serviceBookingId = createRes.body.data.booking.serviceBookingId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/service-bookings/${serviceBookingId}/cancel`)
      .set(authHeader(owner.accessToken))
      .send({ cancellationReason: 'Change of plans' });

    expect(res.status).toBe(200);
    expect(res.body.data.booking.status).toBe('cancelled_by_owner');
  });

  it('rejects owner cancellation without a cancellationReason', async () => {
    const { owner, pet, serviceListingId } = await setupPublishedListing();
    const createRes = await createBooking(owner.accessToken, pet.petId, { serviceListingId });
    const serviceBookingId = createRes.body.data.booking.serviceBookingId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/service-bookings/${serviceBookingId}/cancel`)
      .set(authHeader(owner.accessToken))
      .send({});

    expect(res.status).toBe(400);
  });

  it('returns 403 when a provider attempts to use the owner cancel endpoint', async () => {
    const { owner, pet, provider, serviceListingId } = await setupPublishedListing();
    const createRes = await createBooking(owner.accessToken, pet.petId, { serviceListingId });
    const serviceBookingId = createRes.body.data.booking.serviceBookingId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/service-bookings/${serviceBookingId}/cancel`)
      .set(authHeader(provider.accessToken))
      .send({ cancellationReason: 'x' });

    expect(res.status).toBe(403);
  });
});
