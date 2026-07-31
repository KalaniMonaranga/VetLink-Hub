import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerOwner, registerApprovedProvider } from '../helpers/authTestHelper.js';
import { buildAdoptionListingPayload, buildAdoptionApplicationPayload } from '../helpers/factoryHelper.js';

const registerAdoptionCenterProvider = async (overrides = {}) =>
  registerApprovedProvider({ providerType: 'adoption_center', ...overrides });

const createListing = async (providerToken, overrides = {}) => {
  const request = await getRequestAgent();
  return request
    .post('/api/v1/provider/adoption-listings')
    .set(authHeader(providerToken))
    .send(buildAdoptionListingPayload(overrides));
};

const createPublishedListing = async (providerToken, overrides = {}) => {
  const request = await getRequestAgent();
  const createRes = await createListing(providerToken, overrides);
  const adoptionListingId = createRes.body.data.listing.adoptionListingId;
  await request.patch(`/api/v1/provider/adoption-listings/${adoptionListingId}/publish`).set(authHeader(providerToken));
  return { adoptionListingId };
};

describe('Adoptions - Listings', () => {
  it('creates a draft adoption listing for an adoption-center provider', async () => {
    const provider = await registerAdoptionCenterProvider();

    const res = await createListing(provider.accessToken);

    expect(res.status).toBe(201);
    expect(res.body.data.listing.adoptionListingId).toMatch(/^ADP-\d{6}$/);
    expect(res.body.data.listing.status).toBe('draft');
  });

  it('rejects listing creation by a non-adoption-center provider', async () => {
    const provider = await registerApprovedProvider({ providerType: 'grooming' });

    const res = await createListing(provider.accessToken);

    expect(res.status).toBe(403);
  });

  it('rejects creation with an invalid species', async () => {
    const provider = await registerAdoptionCenterProvider();

    const res = await createListing(provider.accessToken, { species: 'dragon' });

    expect(res.status).toBe(400);
  });

  it('returns 401 without authentication', async () => {
    const request = await getRequestAgent();

    const res = await request.post('/api/v1/provider/adoption-listings').send(buildAdoptionListingPayload());

    expect(res.status).toBe(401);
  });

  it('returns 403 when an owner attempts to create an adoption listing', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/provider/adoption-listings')
      .set(authHeader(owner.accessToken))
      .send(buildAdoptionListingPayload());

    expect(res.status).toBe(403);
  });

  it('publishes a complete draft listing', async () => {
    const provider = await registerAdoptionCenterProvider();
    const createRes = await createListing(provider.accessToken);
    const adoptionListingId = createRes.body.data.listing.adoptionListingId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/provider/adoption-listings/${adoptionListingId}/publish`)
      .set(authHeader(provider.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.listing.status).toBe('published');
  });

  it('rejects publishing an incomplete listing', async () => {
    const provider = await registerAdoptionCenterProvider();
    const createRes = await createListing(provider.accessToken, { description: undefined });
    const adoptionListingId = createRes.body.data.listing.adoptionListingId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/provider/adoption-listings/${adoptionListingId}/publish`)
      .set(authHeader(provider.accessToken));

    expect(res.status).toBe(400);
  });

  it('rejects direct modification of protected fields', async () => {
    const provider = await registerAdoptionCenterProvider();
    const createRes = await createListing(provider.accessToken);
    const adoptionListingId = createRes.body.data.listing.adoptionListingId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/provider/adoption-listings/${adoptionListingId}`)
      .set(authHeader(provider.accessToken))
      .send({ status: 'published' });

    expect(res.status).toBe(403);
  });

  it('rejects marking a published (non-reserved) listing as adopted', async () => {
    const provider = await registerAdoptionCenterProvider();
    const { adoptionListingId } = await createPublishedListing(provider.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/provider/adoption-listings/${adoptionListingId}/mark-adopted`)
      .set(authHeader(provider.accessToken));

    expect(res.status).toBe(400);
  });

  it('closes a listing', async () => {
    const provider = await registerAdoptionCenterProvider();
    const { adoptionListingId } = await createPublishedListing(provider.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/provider/adoption-listings/${adoptionListingId}/close`)
      .set(authHeader(provider.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.listing.status).toBe('closed');
  });

  it('finds a published listing via public search', async () => {
    const provider = await registerAdoptionCenterProvider();
    const { adoptionListingId } = await createPublishedListing(provider.accessToken);
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/adoptions');

    expect(res.status).toBe(200);
    expect(res.body.data.listings.some((l) => l.adoptionListingId === adoptionListingId)).toBe(true);
  });

  it('excludes draft listings from public search', async () => {
    const provider = await registerAdoptionCenterProvider();
    const createRes = await createListing(provider.accessToken);
    const adoptionListingId = createRes.body.data.listing.adoptionListingId;
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/adoptions');

    expect(res.body.data.listings.some((l) => l.adoptionListingId === adoptionListingId)).toBe(false);
  });

  it('returns 404 for a nonexistent adoptionListingId on public lookup', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/adoptions/ADP-999999');

    expect(res.status).toBe(404);
  });

  it('returns 404 (not general leak) when a provider requests another provider\'s listing', async () => {
    const provider1 = await registerAdoptionCenterProvider();
    const provider2 = await registerAdoptionCenterProvider();
    const createRes = await createListing(provider1.accessToken);
    const adoptionListingId = createRes.body.data.listing.adoptionListingId;
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/provider/adoption-listings/${adoptionListingId}`)
      .set(authHeader(provider2.accessToken));

    expect(res.status).toBe(404);
  });
});

describe('Adoptions - Applications', () => {
  const setupPublishedListing = async (overrides = {}) => {
    const provider = await registerAdoptionCenterProvider();
    const { adoptionListingId } = await createPublishedListing(provider.accessToken, overrides);
    return { provider, adoptionListingId };
  };

  const applyToListing = async (ownerToken, adoptionListingId, overrides = {}) => {
    const request = await getRequestAgent();
    return request
      .post(`/api/v1/adoptions/${adoptionListingId}/applications`)
      .set(authHeader(ownerToken))
      .send(buildAdoptionApplicationPayload(overrides));
  };

  it('submits an adoption application for a published listing', async () => {
    const owner = await registerOwner();
    const { adoptionListingId } = await setupPublishedListing();

    const res = await applyToListing(owner.accessToken, adoptionListingId);

    expect(res.status).toBe(201);
    expect(res.body.data.application.adoptionApplicationId).toMatch(/^ADA-\d{6}$/);
    expect(res.body.data.application.status).toBe('submitted');
  });

  it('rejects application with an empty request body', async () => {
    const owner = await registerOwner();
    const { adoptionListingId } = await setupPublishedListing();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/adoptions/${adoptionListingId}/applications`)
      .set(authHeader(owner.accessToken))
      .send({});

    expect(res.status).toBe(400);
  });

  it('rejects applying to a nonexistent/unpublished listing', async () => {
    const owner = await registerOwner();

    const res = await applyToListing(owner.accessToken, 'ADP-999999');

    expect(res.status).toBe(404);
  });

  it('rejects a duplicate active application for the same listing', async () => {
    const owner = await registerOwner();
    const { adoptionListingId } = await setupPublishedListing();

    const first = await applyToListing(owner.accessToken, adoptionListingId);
    expect(first.status).toBe(201);

    const second = await applyToListing(owner.accessToken, adoptionListingId);
    expect(second.status).toBe(409);
  });

  it('returns 401 without authentication', async () => {
    const { adoptionListingId } = await setupPublishedListing();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/adoptions/${adoptionListingId}/applications`)
      .send(buildAdoptionApplicationPayload());

    expect(res.status).toBe(401);
  });

  it('returns 404 (not 403) when an owner requests another owner\'s application', async () => {
    const owner1 = await registerOwner();
    const owner2 = await registerOwner();
    const { adoptionListingId } = await setupPublishedListing();
    const createRes = await applyToListing(owner1.accessToken, adoptionListingId);
    const adoptionApplicationId = createRes.body.data.application.adoptionApplicationId;
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/adoption-applications/${adoptionApplicationId}`)
      .set(authHeader(owner2.accessToken));

    expect(res.status).toBe(404);
  });

  it('withdraws a submitted application', async () => {
    const owner = await registerOwner();
    const { adoptionListingId } = await setupPublishedListing();
    const createRes = await applyToListing(owner.accessToken, adoptionListingId);
    const adoptionApplicationId = createRes.body.data.application.adoptionApplicationId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/adoption-applications/${adoptionApplicationId}/withdraw`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.application.status).toBe('withdrawn');
  });

  it('rejects withdrawing an already-withdrawn application (invalid transition)', async () => {
    const owner = await registerOwner();
    const { adoptionListingId } = await setupPublishedListing();
    const createRes = await applyToListing(owner.accessToken, adoptionListingId);
    const adoptionApplicationId = createRes.body.data.application.adoptionApplicationId;
    const request = await getRequestAgent();

    await request
      .patch(`/api/v1/adoption-applications/${adoptionApplicationId}/withdraw`)
      .set(authHeader(owner.accessToken));

    const res = await request
      .patch(`/api/v1/adoption-applications/${adoptionApplicationId}/withdraw`)
      .set(authHeader(owner.accessToken));

    expect(res.status).toBe(400);
  });

  it('lets the provider list, review, and approve an application', async () => {
    const owner = await registerOwner();
    const { provider, adoptionListingId } = await setupPublishedListing();
    const createRes = await applyToListing(owner.accessToken, adoptionListingId);
    const adoptionApplicationId = createRes.body.data.application.adoptionApplicationId;
    const request = await getRequestAgent();

    const listRes = await request.get('/api/v1/provider/adoption-applications').set(authHeader(provider.accessToken));
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.applications.map((a) => a.adoptionApplicationId)).toContain(adoptionApplicationId);

    const reviewRes = await request
      .patch(`/api/v1/provider/adoption-applications/${adoptionApplicationId}/review`)
      .set(authHeader(provider.accessToken));
    expect(reviewRes.status).toBe(200);
    expect(reviewRes.body.data.application.status).toBe('under_review');

    const approveRes = await request
      .patch(`/api/v1/provider/adoption-applications/${adoptionApplicationId}/approve`)
      .set(authHeader(provider.accessToken));
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.application.status).toBe('approved');
  });

  it('auto-rejects other active applicants when one application is approved', async () => {
    const owner1 = await registerOwner();
    const owner2 = await registerOwner();
    const { provider, adoptionListingId } = await setupPublishedListing();
    const app1 = await applyToListing(owner1.accessToken, adoptionListingId);
    const app2 = await applyToListing(owner2.accessToken, adoptionListingId);
    const request = await getRequestAgent();

    await request
      .patch(`/api/v1/provider/adoption-applications/${app1.body.data.application.adoptionApplicationId}/approve`)
      .set(authHeader(provider.accessToken));

    const check = await request
      .get(`/api/v1/provider/adoption-applications/${app2.body.data.application.adoptionApplicationId}`)
      .set(authHeader(provider.accessToken));

    expect(check.body.data.application.status).toBe('rejected');
  });

  it('marks the listing as reserved once an application is approved, then allows marking it adopted', async () => {
    const owner = await registerOwner();
    const { provider, adoptionListingId } = await setupPublishedListing();
    const createRes = await applyToListing(owner.accessToken, adoptionListingId);
    const adoptionApplicationId = createRes.body.data.application.adoptionApplicationId;
    const request = await getRequestAgent();

    await request
      .patch(`/api/v1/provider/adoption-applications/${adoptionApplicationId}/approve`)
      .set(authHeader(provider.accessToken));

    const listingCheck = await request
      .get(`/api/v1/provider/adoption-listings/${adoptionListingId}`)
      .set(authHeader(provider.accessToken));
    expect(listingCheck.body.data.listing.status).toBe('reserved');

    const adoptedRes = await request
      .patch(`/api/v1/provider/adoption-listings/${adoptionListingId}/mark-adopted`)
      .set(authHeader(provider.accessToken));
    expect(adoptedRes.status).toBe(200);
    expect(adoptedRes.body.data.listing.status).toBe('adopted');
  });

  it('rejects an application with a reason', async () => {
    const owner = await registerOwner();
    const { provider, adoptionListingId } = await setupPublishedListing();
    const createRes = await applyToListing(owner.accessToken, adoptionListingId);
    const adoptionApplicationId = createRes.body.data.application.adoptionApplicationId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/provider/adoption-applications/${adoptionApplicationId}/reject`)
      .set(authHeader(provider.accessToken))
      .send({ rejectionReason: 'Living situation not suitable' });

    expect(res.status).toBe(200);
    expect(res.body.data.application.status).toBe('rejected');
  });

  it('rejects rejection requests missing a rejectionReason', async () => {
    const owner = await registerOwner();
    const { provider, adoptionListingId } = await setupPublishedListing();
    const createRes = await applyToListing(owner.accessToken, adoptionListingId);
    const adoptionApplicationId = createRes.body.data.application.adoptionApplicationId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/provider/adoption-applications/${adoptionApplicationId}/reject`)
      .set(authHeader(provider.accessToken))
      .send({});

    expect(res.status).toBe(400);
  });

  it('returns 403 when a veterinarian attempts to submit an adoption application', async () => {
    const { registerApprovedVeterinarian } = await import('../helpers/authTestHelper.js');
    const vet = await registerApprovedVeterinarian();
    const { adoptionListingId } = await setupPublishedListing();

    const res = await applyToListing(vet.accessToken, adoptionListingId);

    expect(res.status).toBe(403);
  });
});
