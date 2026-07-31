import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerOwner, registerAdminDirectly, setupCompletedServiceBooking } from '../helpers/authTestHelper.js';
import { buildReviewPayload } from '../helpers/factoryHelper.js';

const createReview = async (ownerToken, serviceBookingId, overrides = {}) => {
  const request = await getRequestAgent();
  return request
    .post(`/api/v1/service-bookings/${serviceBookingId}/review`)
    .set(authHeader(ownerToken))
    .send(buildReviewPayload(overrides));
};

describe('Reviews - Creation', () => {
  it('submits a review for a completed service booking', async () => {
    const { owner, serviceBookingId } = await setupCompletedServiceBooking();

    const res = await createReview(owner.accessToken, serviceBookingId);

    expect(res.status).toBe(201);
    expect(res.body.data.review.reviewId).toMatch(/^REV-\d{6}$/);
    expect(res.body.data.review.status).toBe('published');
  });

  it('rejects a review with an out-of-range rating', async () => {
    const { owner, serviceBookingId } = await setupCompletedServiceBooking();

    const res = await createReview(owner.accessToken, serviceBookingId, { rating: 7 });

    expect(res.status).toBe(400);
  });

  it('rejects a review with a non-integer rating', async () => {
    const { owner, serviceBookingId } = await setupCompletedServiceBooking();

    const res = await createReview(owner.accessToken, serviceBookingId, { rating: 4.5 });

    expect(res.status).toBe(400);
  });

  it('rejects direct modification of protected fields on create', async () => {
    const { owner, serviceBookingId } = await setupCompletedServiceBooking();

    const res = await createReview(owner.accessToken, serviceBookingId, { status: 'hidden' });

    expect(res.status).toBe(403);
  });

  it('rejects a duplicate review for the same booking', async () => {
    const { owner, serviceBookingId } = await setupCompletedServiceBooking();

    const first = await createReview(owner.accessToken, serviceBookingId);
    expect(first.status).toBe(201);

    const second = await createReview(owner.accessToken, serviceBookingId);
    expect(second.status).toBe(409);
  });

  it('rejects a review for a booking that is not completed', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();
    const { registerApprovedProvider, setupFullWeekProviderAvailability } = await import('../helpers/authTestHelper.js');
    const { buildPetPayload, buildServiceListingPayload, buildServiceBookingPayload } = await import(
      '../helpers/factoryHelper.js'
    );

    const petRes = await request.post('/api/v1/pets').set(authHeader(owner.accessToken)).send(buildPetPayload());
    const pet = petRes.body.data.pet;
    const provider = await registerApprovedProvider();
    await setupFullWeekProviderAvailability(provider.accessToken);
    const listingRes = await request
      .post('/api/v1/provider/services')
      .set(authHeader(provider.accessToken))
      .send(buildServiceListingPayload());
    const serviceListingId = listingRes.body.data.listing.serviceListingId;
    await request.patch(`/api/v1/provider/services/${serviceListingId}/publish`).set(authHeader(provider.accessToken));

    const bookingRes = await request
      .post(`/api/v1/pets/${pet.petId}/service-bookings`)
      .set(authHeader(owner.accessToken))
      .send(buildServiceBookingPayload({ serviceListingId }));
    const serviceBookingId = bookingRes.body.data.booking.serviceBookingId;

    const res = await createReview(owner.accessToken, serviceBookingId);

    expect(res.status).toBe(400);
  });

  it('returns 404 (not general leak) when reviewing another owner\'s booking', async () => {
    const { serviceBookingId } = await setupCompletedServiceBooking();
    const otherOwner = await registerOwner();

    const res = await createReview(otherOwner.accessToken, serviceBookingId);

    expect(res.status).toBe(404);
  });

  it('returns 401 without authentication', async () => {
    const { serviceBookingId } = await setupCompletedServiceBooking();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/service-bookings/${serviceBookingId}/review`)
      .send(buildReviewPayload());

    expect(res.status).toBe(401);
  });
});

describe('Reviews - Owner Management', () => {
  it('lists the reviewer\'s own reviews', async () => {
    const { owner, serviceBookingId } = await setupCompletedServiceBooking();
    await createReview(owner.accessToken, serviceBookingId);
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/reviews/me').set(authHeader(owner.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.reviews).toHaveLength(1);
  });

  it('updates a review\'s rating and comment', async () => {
    const { owner, serviceBookingId } = await setupCompletedServiceBooking();
    const createRes = await createReview(owner.accessToken, serviceBookingId);
    const reviewId = createRes.body.data.review.reviewId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/reviews/${reviewId}`)
      .set(authHeader(owner.accessToken))
      .send({ rating: 3, comment: 'Updated my opinion' });

    expect(res.status).toBe(200);
    expect(res.body.data.review.rating).toBe(3);
  });

  it('rejects updates by a non-owning reviewer', async () => {
    const { owner, serviceBookingId } = await setupCompletedServiceBooking();
    const createRes = await createReview(owner.accessToken, serviceBookingId);
    const reviewId = createRes.body.data.review.reviewId;

    const otherOwner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/reviews/${reviewId}`)
      .set(authHeader(otherOwner.accessToken))
      .send({ rating: 1 });

    expect(res.status).toBe(404);
  });

  it('soft-deletes a review and excludes it from the owner\'s list', async () => {
    const { owner, serviceBookingId } = await setupCompletedServiceBooking();
    const createRes = await createReview(owner.accessToken, serviceBookingId);
    const reviewId = createRes.body.data.review.reviewId;
    const request = await getRequestAgent();

    const deleteRes = await request.delete(`/api/v1/reviews/${reviewId}`).set(authHeader(owner.accessToken));
    expect(deleteRes.status).toBe(200);

    const listRes = await request.get('/api/v1/reviews/me').set(authHeader(owner.accessToken));
    expect(listRes.body.data.reviews).toHaveLength(0);
  });
});

describe('Reviews - Provider Response & Public Listing', () => {
  it('lets the provider list reviews and respond', async () => {
    const { owner, provider, serviceBookingId } = await setupCompletedServiceBooking();
    const createRes = await createReview(owner.accessToken, serviceBookingId);
    const reviewId = createRes.body.data.review.reviewId;
    const request = await getRequestAgent();

    const listRes = await request.get('/api/v1/provider/reviews').set(authHeader(provider.accessToken));
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.reviews.map((r) => r.reviewId)).toContain(reviewId);

    const respondRes = await request
      .patch(`/api/v1/provider/reviews/${reviewId}/respond`)
      .set(authHeader(provider.accessToken))
      .send({ message: 'Thank you for your feedback!' });

    expect(respondRes.status).toBe(200);
    expect(respondRes.body.data.review.providerResponse.message).toBe('Thank you for your feedback!');
  });

  it('rejects a response with an empty message', async () => {
    const { owner, provider, serviceBookingId } = await setupCompletedServiceBooking();
    const createRes = await createReview(owner.accessToken, serviceBookingId);
    const reviewId = createRes.body.data.review.reviewId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/provider/reviews/${reviewId}/respond`)
      .set(authHeader(provider.accessToken))
      .send({ message: '   ' });

    expect(res.status).toBe(400);
  });

  it('lists published reviews and a rating summary for a service listing', async () => {
    const { owner, serviceListingId, serviceBookingId } = await setupCompletedServiceBooking();
    await createReview(owner.accessToken, serviceBookingId, { rating: 4 });
    const request = await getRequestAgent();

    const res = await request.get(`/api/v1/marketplace/services/${serviceListingId}/reviews`);

    expect(res.status).toBe(200);
    expect(res.body.data.reviews).toHaveLength(1);
    expect(res.body.data.totalReviews).toBe(1);
    expect(res.body.data.averageRating).toBe(4);
  });

  it('lists published reviews for a provider by business ID', async () => {
    const { owner, provider, serviceBookingId } = await setupCompletedServiceBooking();
    await createReview(owner.accessToken, serviceBookingId);
    const request = await getRequestAgent();

    const res = await request.get(`/api/v1/marketplace/providers/${provider.providerId}/reviews`);

    expect(res.status).toBe(200);
    expect(res.body.data.reviews).toHaveLength(1);
  });
});

describe('Reviews - Admin Moderation', () => {
  it('hides a review with a reason', async () => {
    const { owner, serviceBookingId } = await setupCompletedServiceBooking();
    const createRes = await createReview(owner.accessToken, serviceBookingId);
    const reviewId = createRes.body.data.review.reviewId;
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/reviews/${reviewId}/hide`)
      .set(authHeader(adminToken))
      .send({ moderationReason: 'Contains inappropriate content' });

    expect(res.status).toBe(200);
    expect(res.body.data.review.status).toBe('hidden');
  });

  it('rejects hiding without a moderationReason', async () => {
    const { owner, serviceBookingId } = await setupCompletedServiceBooking();
    const createRes = await createReview(owner.accessToken, serviceBookingId);
    const reviewId = createRes.body.data.review.reviewId;
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.patch(`/api/v1/admin/reviews/${reviewId}/hide`).set(authHeader(adminToken)).send({});

    expect(res.status).toBe(400);
  });

  it('unhides a review', async () => {
    const { owner, serviceBookingId } = await setupCompletedServiceBooking();
    const createRes = await createReview(owner.accessToken, serviceBookingId);
    const reviewId = createRes.body.data.review.reviewId;
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    await request
      .patch(`/api/v1/admin/reviews/${reviewId}/hide`)
      .set(authHeader(adminToken))
      .send({ moderationReason: 'temp hide' });

    const res = await request.patch(`/api/v1/admin/reviews/${reviewId}/unhide`).set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.review.status).toBe('published');
  });

  it('flags a review with a reason', async () => {
    const { owner, serviceBookingId } = await setupCompletedServiceBooking();
    const createRes = await createReview(owner.accessToken, serviceBookingId);
    const reviewId = createRes.body.data.review.reviewId;
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/reviews/${reviewId}/flag`)
      .set(authHeader(adminToken))
      .send({ moderationReason: 'Possible fake review' });

    expect(res.status).toBe(200);
    expect(res.body.data.review.status).toBe('flagged');
  });

  it('a hidden review is excluded from the public service listing reviews', async () => {
    const { owner, serviceListingId, serviceBookingId } = await setupCompletedServiceBooking();
    const createRes = await createReview(owner.accessToken, serviceBookingId);
    const reviewId = createRes.body.data.review.reviewId;
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    await request
      .patch(`/api/v1/admin/reviews/${reviewId}/hide`)
      .set(authHeader(adminToken))
      .send({ moderationReason: 'Hidden for test' });

    const res = await request.get(`/api/v1/marketplace/services/${serviceListingId}/reviews`);

    expect(res.body.data.reviews).toHaveLength(0);
  });

  it('returns 403 when a non-admin attempts to hide a review', async () => {
    const { owner, serviceBookingId } = await setupCompletedServiceBooking();
    const createRes = await createReview(owner.accessToken, serviceBookingId);
    const reviewId = createRes.body.data.review.reviewId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/reviews/${reviewId}/hide`)
      .set(authHeader(owner.accessToken))
      .send({ moderationReason: 'x' });

    expect(res.status).toBe(403);
  });

  it('returns 401 without authentication for admin moderation', async () => {
    const { owner, serviceBookingId } = await setupCompletedServiceBooking();
    const createRes = await createReview(owner.accessToken, serviceBookingId);
    const reviewId = createRes.body.data.review.reviewId;
    const request = await getRequestAgent();

    const res = await request.patch(`/api/v1/admin/reviews/${reviewId}/hide`).send({ moderationReason: 'x' });

    expect(res.status).toBe(401);
  });
});
