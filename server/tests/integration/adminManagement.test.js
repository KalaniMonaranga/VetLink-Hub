import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import {
  registerAdminDirectly,
  registerOwner,
  registerApprovedProvider,
  registerApprovedVeterinarian,
  registerApprovedClinicWithManager,
  setupCompletedServiceBooking,
} from '../helpers/authTestHelper.js';

describe('Admin User Management', () => {
  it('lists users for an admin', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { user } = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/users').set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.items.some((u) => u.userId === user.userId)).toBe(true);
    expect(res.body.data.pagination).toBeDefined();
  });

  it('filters users by role', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { user } = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/users')
      .query({ role: 'owner' })
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.items.every((u) => u.role === 'owner')).toBe(true);
    expect(res.body.data.items.some((u) => u.userId === user.userId)).toBe(true);
  });

  it('searches users by business ID', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { user } = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/users')
      .query({ search: user.userId })
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.items.some((u) => u.userId === user.userId)).toBe(true);
  });

  it('rejects an invalid role filter', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/users')
      .query({ role: 'not_a_role' })
      .set(authHeader(adminToken));

    expect(res.status).toBe(400);
  });

  it('retrieves a single user with a profile summary', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { user } = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.get(`/api/v1/admin/users/${user.userId}`).set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.user.userId).toBe(user.userId);
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.profileSummary).toBeDefined();
  });

  it('returns 404 for a nonexistent user business ID', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/users/USR-999999').set(authHeader(adminToken));

    expect(res.status).toBe(404);
  });

  it('suspends a user with a reason and blocks their next request', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { user, accessToken: ownerToken } = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/users/${user.userId}/suspend`)
      .set(authHeader(adminToken))
      .send({ reason: 'Suspicious activity reported' });

    expect(res.status).toBe(200);
    expect(res.body.data.user.accountStatus).toBe('suspended');

    const meRes = await request.get('/api/v1/auth/me').set(authHeader(ownerToken));
    expect(meRes.status).toBe(403);
  });

  it('requires a reason when suspending a user', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { user } = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/users/${user.userId}/suspend`)
      .set(authHeader(adminToken))
      .send({});

    expect(res.status).toBe(400);
  });

  it('prevents an admin from suspending their own account', async () => {
    const { accessToken: adminToken, user } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/users/${user.userId}/suspend`)
      .set(authHeader(adminToken))
      .send({ reason: 'test' });

    expect(res.status).toBe(400);
  });

  it('reactivates a suspended user', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { user } = await registerOwner();
    const request = await getRequestAgent();

    await request
      .patch(`/api/v1/admin/users/${user.userId}/suspend`)
      .set(authHeader(adminToken))
      .send({ reason: 'test' });

    const res = await request
      .patch(`/api/v1/admin/users/${user.userId}/reactivate`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.user.accountStatus).toBe('active');
  });

  it('rejects reactivating a user that is not suspended', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { user } = await registerOwner();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/users/${user.userId}/reactivate`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(409);
  });

  it('records an audit log entry after suspending a user', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { user } = await registerOwner();
    const request = await getRequestAgent();

    await request
      .patch(`/api/v1/admin/users/${user.userId}/suspend`)
      .set(authHeader(adminToken))
      .send({ reason: 'test' });

    const res = await request
      .get('/api/v1/admin/audit-logs')
      .query({ entityType: 'user', action: 'suspend' })
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.items.some((entry) => entry.entityId === user.userId)).toBe(true);
  });

  it('returns 403 when a non-admin attempts to list users', async () => {
    const { accessToken } = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/users').set(authHeader(accessToken));

    expect(res.status).toBe(403);
  });

  it('returns 401 when no token is provided', async () => {
    const request = await getRequestAgent();
    const res = await request.get('/api/v1/admin/users');
    expect(res.status).toBe(401);
  });
});

describe('Admin Review Moderation', () => {
  it('lists all reviews for an admin', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { owner, serviceBookingId } = await setupCompletedServiceBooking();
    const request = await getRequestAgent();

    const reviewRes = await request
      .post(`/api/v1/service-bookings/${serviceBookingId}/review`)
      .set(authHeader(owner.accessToken))
      .send({ rating: 5, title: 'Great', comment: 'Excellent service' });
    const reviewId = reviewRes.body.data.review.reviewId;

    const res = await request.get('/api/v1/admin/reviews').set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.items.some((r) => r.reviewId === reviewId)).toBe(true);
  });

  it('retrieves a single review by ID for an admin', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { owner, serviceBookingId } = await setupCompletedServiceBooking();
    const request = await getRequestAgent();

    const reviewRes = await request
      .post(`/api/v1/service-bookings/${serviceBookingId}/review`)
      .set(authHeader(owner.accessToken))
      .send({ rating: 4, comment: 'Good' });
    const reviewId = reviewRes.body.data.review.reviewId;

    const res = await request.get(`/api/v1/admin/reviews/${reviewId}`).set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.review.reviewId).toBe(reviewId);
  });

  it('hides a review with a moderation reason and preserves the original text', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { owner, serviceBookingId } = await setupCompletedServiceBooking();
    const request = await getRequestAgent();

    const reviewRes = await request
      .post(`/api/v1/service-bookings/${serviceBookingId}/review`)
      .set(authHeader(owner.accessToken))
      .send({ rating: 1, comment: 'Original comment text' });
    const reviewId = reviewRes.body.data.review.reviewId;

    const res = await request
      .patch(`/api/v1/admin/reviews/${reviewId}/hide`)
      .set(authHeader(adminToken))
      .send({ moderationReason: 'Contains inappropriate language' });

    expect(res.status).toBe(200);
    expect(res.body.data.review.status).toBe('hidden');
    expect(res.body.data.review.comment).toBe('Original comment text');
  });

  it('returns 403 when a non-admin attempts to list all reviews', async () => {
    const { accessToken } = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/reviews').set(authHeader(accessToken));

    expect(res.status).toBe(403);
  });
});

describe('Admin Marketplace Moderation', () => {
  it('lists service listings for an admin', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { serviceListingId } = await setupCompletedServiceBooking();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/marketplace/services').set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.items.some((l) => l.serviceListingId === serviceListingId)).toBe(true);
  });

  it('suspends a published service listing with a reason', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { serviceListingId } = await setupCompletedServiceBooking();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/marketplace/services/${serviceListingId}/suspend`)
      .set(authHeader(adminToken))
      .send({ moderationReason: 'Policy violation' });

    expect(res.status).toBe(200);
    expect(res.body.data.listing.status).toBe('paused');
  });

  it('requires a moderation reason to suspend a service listing', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { serviceListingId } = await setupCompletedServiceBooking();
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/admin/marketplace/services/${serviceListingId}/suspend`)
      .set(authHeader(adminToken))
      .send({});

    expect(res.status).toBe(400);
  });

  it('returns 403 when a provider attempts to access admin marketplace moderation', async () => {
    const { accessToken } = await registerApprovedProvider();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/marketplace/services').set(authHeader(accessToken));

    expect(res.status).toBe(403);
  });

  it('lists service bookings for an admin with provider/pet business IDs', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { serviceBookingId, provider, pet } = await setupCompletedServiceBooking();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/marketplace/bookings').set(authHeader(adminToken));

    expect(res.status).toBe(200);
    const found = res.body.data.items.find((b) => b.serviceBookingId === serviceBookingId);
    expect(found).toBeDefined();
    expect(found.providerSnapshot.providerId).toBe(provider.providerId);
    expect(found.petSnapshot.petId).toBe(pet.petId);
  });

  it('retrieves a single service booking for an admin', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const { serviceBookingId } = await setupCompletedServiceBooking();
    const request = await getRequestAgent();

    const res = await request
      .get(`/api/v1/admin/marketplace/bookings/${serviceBookingId}`)
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.booking.serviceBookingId).toBe(serviceBookingId);
  });

  it('returns 404 for a nonexistent service booking business ID', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/marketplace/bookings/SBK-999999')
      .set(authHeader(adminToken));

    expect(res.status).toBe(404);
  });

  it('returns 403 when a non-admin attempts admin service booking monitoring', async () => {
    const { accessToken } = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/marketplace/bookings').set(authHeader(accessToken));

    expect(res.status).toBe(403);
  });
});

describe('Admin Adoption Moderation', () => {
  it('lists adoption listings for an admin (empty allowed)', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/adoption-listings').set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.items)).toBe(true);
    expect(res.body.data.pagination).toBeDefined();
  });

  it('returns 404 suspending a nonexistent adoption listing', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .patch('/api/v1/admin/adoption-listings/ADL-999999/suspend')
      .set(authHeader(adminToken))
      .send({ moderationReason: 'test' });

    expect(res.status).toBe(404);
  });

  it('lists adoption applications for an admin without exposing contact info', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/adoption-applications').set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.items)).toBe(true);
    res.body.data.items.forEach((item) => {
      expect(item.applicantSnapshot?.email).toBeUndefined();
      expect(item.applicantSnapshot?.phone).toBeUndefined();
      expect(item.answers).toBeUndefined();
    });
  });

  it('returns 404 for a nonexistent adoption application business ID', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/adoption-applications/ADA-999999')
      .set(authHeader(adminToken));

    expect(res.status).toBe(404);
  });

  it('returns 403 when a non-admin attempts admin adoption application monitoring', async () => {
    const { accessToken } = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/adoption-applications').set(authHeader(accessToken));

    expect(res.status).toBe(403);
  });
});

describe('Admin Appointment Monitoring', () => {
  it('lists appointments for an admin (read-only)', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/appointments').set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.items)).toBe(true);
    expect(res.body.data.pagination).toBeDefined();
  });

  it('filters appointments by an invalid status with a 400', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/appointments')
      .query({ status: 'not_a_status' })
      .set(authHeader(adminToken));

    expect(res.status).toBe(400);
  });

  it('returns 404 for a nonexistent appointment business ID', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/appointments/APT-999999').set(authHeader(adminToken));

    expect(res.status).toBe(404);
  });

  it('returns 403 when a veterinarian attempts admin appointment monitoring', async () => {
    const { accessToken } = await registerApprovedVeterinarian();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/appointments').set(authHeader(accessToken));

    expect(res.status).toBe(403);
  });
});

describe('Admin Emergency Monitoring', () => {
  it('lists emergency requests for an admin without exposing description in list view', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/emergency-requests').set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.items)).toBe(true);
    res.body.data.items.forEach((item) => {
      expect(item.description).toBeUndefined();
    });
  });

  it('returns 404 for a nonexistent emergency request business ID', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/emergency-requests/EMR-999999')
      .set(authHeader(adminToken));

    expect(res.status).toBe(404);
  });

  it('returns 403 when an owner attempts admin emergency monitoring', async () => {
    const { accessToken } = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/emergency-requests').set(authHeader(accessToken));

    expect(res.status).toBe(403);
  });
});

describe('Admin Clinic Monitoring', () => {
  it('lists all clinics regardless of verification status', async () => {
    const { adminToken, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/clinics/all').set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.items.some((c) => c.clinicId === clinicId)).toBe(true);
  });

  it('retrieves a single clinic by business ID', async () => {
    const { adminToken, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    const res = await request.get(`/api/v1/admin/clinics/all/${clinicId}`).set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.clinic.clinicId).toBe(clinicId);
  });

  it('filters clinics by verification status', async () => {
    const { adminToken, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/admin/clinics/all')
      .query({ verificationStatus: 'approved' })
      .set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.items.some((c) => c.clinicId === clinicId)).toBe(true);
    expect(res.body.data.items.every((c) => c.verificationStatus === 'approved')).toBe(true);
  });

  it('returns 403 when a non-admin attempts clinic monitoring', async () => {
    const { accessToken } = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/clinics/all').set(authHeader(accessToken));

    expect(res.status).toBe(403);
  });
});
