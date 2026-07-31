import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerApprovedProvider } from '../helpers/authTestHelper.js';
import { buildAdoptionListingPayload } from '../helpers/factoryHelper.js';
import { MINIMAL_PNG_BUFFER, MINIMAL_JPEG_BUFFER } from '../helpers/mediaFixtures.js';

const createAdoptionListing = async (providerToken) => {
  const request = await getRequestAgent();
  const res = await request
    .post('/api/v1/provider/adoption-listings')
    .set(authHeader(providerToken))
    .send(buildAdoptionListingPayload());
  return res.body.data.listing;
};

describe('Adoption listing image uploads', () => {
  it('allows the listing-owning provider to upload an image', async () => {
    const provider = await registerApprovedProvider({ providerType: 'adoption_center' });
    const listing = await createAdoptionListing(provider.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/provider/adoption-listings/${listing.adoptionListingId}/images`)
      .set(authHeader(provider.accessToken))
      .attach('image', MINIMAL_PNG_BUFFER, { filename: 'pet.png', contentType: 'image/png' });

    expect(res.status).toBe(201);
    expect(res.body.data.image.position).toBe(0);
  });

  it('rejects another provider uploading an image to a listing they do not own', async () => {
    const providerA = await registerApprovedProvider({ providerType: 'adoption_center' });
    const providerB = await registerApprovedProvider({ providerType: 'adoption_center' });
    const listing = await createAdoptionListing(providerA.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/provider/adoption-listings/${listing.adoptionListingId}/images`)
      .set(authHeader(providerB.accessToken))
      .attach('image', MINIMAL_PNG_BUFFER, { filename: 'pet.png', contentType: 'image/png' });

    expect(res.status).toBe(404);
  });

  it('enforces a maximum of 6 active images', async () => {
    const provider = await registerApprovedProvider({ providerType: 'adoption_center' });
    const listing = await createAdoptionListing(provider.accessToken);
    const request = await getRequestAgent();

    for (let i = 0; i < 6; i += 1) {
      const res = await request
        .post(`/api/v1/provider/adoption-listings/${listing.adoptionListingId}/images`)
        .set(authHeader(provider.accessToken))
        .attach('image', MINIMAL_PNG_BUFFER, { filename: `img${i}.png`, contentType: 'image/png' });
      expect(res.status).toBe(201);
    }

    const seventh = await request
      .post(`/api/v1/provider/adoption-listings/${listing.adoptionListingId}/images`)
      .set(authHeader(provider.accessToken))
      .attach('image', MINIMAL_PNG_BUFFER, { filename: 'img6.png', contentType: 'image/png' });

    expect(seventh.status).toBe(400);
  });

  it('reorders images and preserves cover-image (position 0) semantics', async () => {
    const provider = await registerApprovedProvider({ providerType: 'adoption_center' });
    const listing = await createAdoptionListing(provider.accessToken);
    const request = await getRequestAgent();

    const first = await request
      .post(`/api/v1/provider/adoption-listings/${listing.adoptionListingId}/images`)
      .set(authHeader(provider.accessToken))
      .attach('image', MINIMAL_PNG_BUFFER, { filename: 'a.png', contentType: 'image/png' });
    const second = await request
      .post(`/api/v1/provider/adoption-listings/${listing.adoptionListingId}/images`)
      .set(authHeader(provider.accessToken))
      .attach('image', MINIMAL_JPEG_BUFFER, { filename: 'b.jpg', contentType: 'image/jpeg' });

    const firstId = first.body.data.image.mediaAssetId;
    const secondId = second.body.data.image.mediaAssetId;

    const reorderRes = await request
      .patch(`/api/v1/provider/adoption-listings/${listing.adoptionListingId}/images/reorder`)
      .set(authHeader(provider.accessToken))
      .send({ mediaAssetIds: [secondId, firstId] });

    expect(reorderRes.status).toBe(200);
    expect(reorderRes.body.data.images[0].mediaAssetId).toBe(secondId);
    expect(reorderRes.body.data.images[0].position).toBe(0);
    expect(reorderRes.body.data.images[1].mediaAssetId).toBe(firstId);
    expect(reorderRes.body.data.images[1].position).toBe(1);
  });

  it('rejects a reorder list that does not exactly match the current active images', async () => {
    const provider = await registerApprovedProvider({ providerType: 'adoption_center' });
    const listing = await createAdoptionListing(provider.accessToken);
    const request = await getRequestAgent();

    await request
      .post(`/api/v1/provider/adoption-listings/${listing.adoptionListingId}/images`)
      .set(authHeader(provider.accessToken))
      .attach('image', MINIMAL_PNG_BUFFER, { filename: 'a.png', contentType: 'image/png' });

    const reorderRes = await request
      .patch(`/api/v1/provider/adoption-listings/${listing.adoptionListingId}/images/reorder`)
      .set(authHeader(provider.accessToken))
      .send({ mediaAssetIds: ['MDA-999999'] });

    expect(reorderRes.status).toBe(400);
  });

  it('removes a deleted image from public responses', async () => {
    const provider = await registerApprovedProvider({ providerType: 'adoption_center' });
    const listing = await createAdoptionListing(provider.accessToken);
    const request = await getRequestAgent();

    const uploadRes = await request
      .post(`/api/v1/provider/adoption-listings/${listing.adoptionListingId}/images`)
      .set(authHeader(provider.accessToken))
      .attach('image', MINIMAL_PNG_BUFFER, { filename: 'a.png', contentType: 'image/png' });
    const mediaAssetId = uploadRes.body.data.image.mediaAssetId;

    await request
      .delete(`/api/v1/provider/adoption-listings/${listing.adoptionListingId}/images/${mediaAssetId}`)
      .set(authHeader(provider.accessToken));

    const publicRes = await request.get(`/api/v1/adoptions/${listing.adoptionListingId}/images`);
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.data.images).toHaveLength(0);
  });
});
