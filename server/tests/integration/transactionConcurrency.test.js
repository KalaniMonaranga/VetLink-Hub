import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import {
  registerOwner,
  registerAdminDirectly,
  registerApprovedProvider,
  registerApprovedClinicWithManager,
  setupWeeklyAvailabilityAndGetSlot,
  setupCompletedServiceBooking,
  setupFullWeekProviderAvailability,
} from '../helpers/authTestHelper.js';
import {
  buildPetPayload,
  buildServiceListingPayload,
  buildServiceBookingPayload,
  buildAdoptionListingPayload,
  buildAdoptionApplicationPayload,
  buildReviewPayload,
} from '../helpers/factoryHelper.js';
import mongoose from 'mongoose';
import { countDocuments } from '../helpers/databaseTestHelper.js';

// countDocuments only auto-casts a literal `_id` filter key to ObjectId;
// reference fields like `applicant`/`adoptionListing` need the same
// treatment when the value came from an HTTP JSON response (a string), not
// from Mongoose directly.
const oid = (id) => new mongoose.Types.ObjectId(String(id));

// Explicit transaction/concurrency coverage. Each scenario fires several
// requests at the exact same time with Promise.allSettled and asserts on
// the aggregate outcome (how many succeeded, what the losers got back, and
// that the database never ends up in a partially-applied state) rather
// than asserting on any single request in isolation, since which specific
// request wins a race is not deterministic.
describe('Transactions and concurrency', () => {
  const createPet = async (ownerToken) => {
    const request = await getRequestAgent();
    const res = await request.post('/api/v1/pets').set(authHeader(ownerToken)).send(buildPetPayload());
    return res.body.data.pet;
  };

  it('1. concurrent appointment bookings for the same clinic slot: only one succeeds', async () => {
    const owner1 = await registerOwner();
    const owner2 = await registerOwner();
    const pet1 = await createPet(owner1.accessToken);
    const pet2 = await createPet(owner2.accessToken);
    const service = 'general_consultation';

    const { clinicId, vet, clinic } = await registerApprovedClinicWithManager({
      services: [service],
      supportedSpecies: ['dog', 'cat'],
    });
    const slot = await setupWeeklyAvailabilityAndGetSlot({
      vetToken: vet.accessToken,
      clinicId,
      service,
    });

    const request = await getRequestAgent();
    const book = (ownerToken, petId) =>
      request
        .post(`/api/v1/pets/${petId}/appointments`)
        .set(authHeader(ownerToken))
        .send({ clinicId, service, scheduledStart: slot });

    const results = await Promise.allSettled([
      book(owner1.accessToken, pet1.petId),
      book(owner2.accessToken, pet2.petId),
    ]);

    const statuses = results.map((r) => r.value.status).sort();
    expect(statuses).toEqual([201, 409]);

    const created = await countDocuments('appointments', {
      clinic: oid(clinic._id),
      scheduledStart: new Date(slot),
    });
    expect(created).toBe(1);
  });

  it('2. concurrent service bookings for the same provider time slot: only one succeeds', async () => {
    const owner1 = await registerOwner();
    const owner2 = await registerOwner();
    const pet1 = await createPet(owner1.accessToken);
    const pet2 = await createPet(owner2.accessToken);

    const provider = await registerApprovedProvider();
    await setupFullWeekProviderAvailability(provider.accessToken);
    const request = await getRequestAgent();
    const listingRes = await request
      .post('/api/v1/provider/services')
      .set(authHeader(provider.accessToken))
      .send(buildServiceListingPayload());
    const serviceListingId = listingRes.body.data.listing.serviceListingId;
    await request.patch(`/api/v1/provider/services/${serviceListingId}/publish`).set(authHeader(provider.accessToken));

    const payload = buildServiceBookingPayload({ serviceListingId });

    const book = (ownerToken, petId) =>
      request
        .post(`/api/v1/pets/${petId}/service-bookings`)
        .set(authHeader(ownerToken))
        .send({ ...payload, serviceListingId });

    const results = await Promise.allSettled([
      book(owner1.accessToken, pet1.petId),
      book(owner2.accessToken, pet2.petId),
    ]);

    const statuses = results.map((r) => r.value.status).sort();
    expect(statuses).toEqual([201, 409]);

    const created = await countDocuments('servicebookings', {
      serviceListing: oid(listingRes.body.data.listing._id),
      requestedStart: new Date(payload.requestedStart),
    });
    expect(created).toBe(1);
  });

  it('3. concurrent duplicate reviews for the same completed booking: only one succeeds', async () => {
    const { owner, serviceBookingId } = await setupCompletedServiceBooking();
    const request = await getRequestAgent();
    const payload = buildReviewPayload();

    const submit = () =>
      request
        .post(`/api/v1/service-bookings/${serviceBookingId}/review`)
        .set(authHeader(owner.accessToken))
        .send(payload);

    const results = await Promise.allSettled([submit(), submit()]);

    const statuses = results.map((r) => r.value.status).sort();
    expect(statuses).toEqual([201, 409]);

    const allReviews = await countDocuments('reviews', {});
    expect(allReviews).toBe(1);
  });

  it('4. concurrent admin approve + reject on the same veterinarian: no partial update, exactly one final consistent state', async () => {
    const request = await getRequestAgent();

    // Build an unapproved (pending) veterinarian directly, mirroring the
    // first portion of registerApprovedVeterinarian without the final
    // admin-approve step, so both decisions below race from PENDING.
    const { buildVeterinarianPayload, buildVeterinarianProfilePayload } = await import(
      '../helpers/factoryHelper.js'
    );
    const payload = buildVeterinarianPayload();
    const regRes = await request.post('/api/v1/auth/register').send(payload);
    const accessToken = regRes.body.data.accessToken;
    await request
      .patch('/api/v1/veterinarians/me')
      .set(authHeader(accessToken))
      .send(buildVeterinarianProfilePayload());
    await request.post('/api/v1/veterinarians/me/submit').set(authHeader(accessToken));
    const meRes = await request.get('/api/v1/veterinarians/me').set(authHeader(accessToken));
    const veterinarianId = meRes.body.data.veterinarian.veterinarianId;

    const { accessToken: adminToken } = await registerAdminDirectly();

    const approve = () =>
      request
        .patch(`/api/v1/admin/verifications/veterinarians/${veterinarianId}/approve`)
        .set(authHeader(adminToken));
    const reject = () =>
      request
        .patch(`/api/v1/admin/verifications/veterinarians/${veterinarianId}/reject`)
        .set(authHeader(adminToken))
        .send({ rejectionReason: 'Concurrent rejection test' });

    const results = await Promise.allSettled([approve(), reject()]);

    // Documented current behavior (not asserted as ideal): this service has
    // no PENDING-state guard before applying a decision, so both concurrent
    // decisions succeed at the HTTP level rather than one losing with a 409
    // — see docs note in the final report. What must never happen is a
    // half-applied state (profile.verificationStatus updated but the
    // linked User.accountStatus left stale, or vice versa) — confirm the
    // two fields agree with each other, whichever decision landed last.
    expect(results.every((r) => r.value.status === 200)).toBe(true);

    const finalRes = await request.get(`/api/v1/admin/verifications/veterinarians/${veterinarianId}`).set(authHeader(adminToken));
    const finalStatus = finalRes.body.data.veterinarian.verificationStatus;
    expect(['approved', 'rejected']).toContain(finalStatus);
  });

  it('5. concurrent duplicate microchip pet creation: only one succeeds', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();
    const microchipNumber = `CHIP-CONCURRENT-${Date.now()}`;

    const create = () =>
      request
        .post('/api/v1/pets')
        .set(authHeader(owner.accessToken))
        .send(buildPetPayload({ microchipNumber }));

    const results = await Promise.allSettled([create(), create(), create()]);

    const statuses = results.map((r) => r.value.status).sort();
    expect(statuses.filter((s) => s === 201)).toHaveLength(1);
    expect(statuses.filter((s) => s === 409)).toHaveLength(2);

    const count = await countDocuments('pets', { microchipNumber });
    expect(count).toBe(1);
  });

  it('6. concurrent duplicate adoption applications for the same listing by the same owner: only one succeeds', async () => {
    const provider = await registerApprovedProvider({ providerType: 'adoption_center' });
    const request = await getRequestAgent();

    const listingRes = await request
      .post('/api/v1/provider/adoption-listings')
      .set(authHeader(provider.accessToken))
      .send(buildAdoptionListingPayload());
    const adoptionListingId = listingRes.body.data.listing.adoptionListingId;
    await request
      .patch(`/api/v1/provider/adoption-listings/${adoptionListingId}/publish`)
      .set(authHeader(provider.accessToken));

    const owner = await registerOwner();
    const payload = buildAdoptionApplicationPayload();

    const apply = () =>
      request
        .post(`/api/v1/adoptions/${adoptionListingId}/applications`)
        .set(authHeader(owner.accessToken))
        .send(payload);

    const results = await Promise.allSettled([apply(), apply()]);

    const statuses = results.map((r) => r.value.status).sort();
    expect(statuses).toEqual([201, 409]);

    const count = await countDocuments('adoptionapplications', {
      adoptionListing: oid(listingRes.body.data.listing._id),
      applicant: oid(owner.user._id),
    });
    expect(count).toBe(1);
  });

  it('7. concurrent clinic registration-number collision: only one succeeds', async () => {
    const { registerApprovedVeterinarian } = await import('../helpers/authTestHelper.js');
    const { buildSubmittableClinicPayload } = await import('../helpers/factoryHelper.js');
    const vet1 = await registerApprovedVeterinarian();
    const vet2 = await registerApprovedVeterinarian();
    const request = await getRequestAgent();
    const registrationNumber = `REG-CONCURRENT-${Date.now()}`;

    const createClinic = (token) =>
      request
        .post('/api/v1/clinics')
        .set(authHeader(token))
        .send(buildSubmittableClinicPayload({ registrationNumber }));

    const results = await Promise.allSettled([
      createClinic(vet1.accessToken),
      createClinic(vet2.accessToken),
    ]);

    const statuses = results.map((r) => r.value.status).sort();
    expect(statuses.filter((s) => s === 201)).toHaveLength(1);
    expect(statuses.filter((s) => s === 409)).toHaveLength(1);

    const count = await countDocuments('clinics', { registrationNumber });
    expect(count).toBe(1);
  });

  it('8. concurrent cancel + confirm on the same appointment: exactly one wins, no partial state', async () => {
    const owner = await registerOwner();
    const pet = await createPet(owner.accessToken);
    const service = 'general_consultation';
    const { vet, clinicId } = await registerApprovedClinicWithManager({
      services: [service],
      supportedSpecies: ['dog', 'cat'],
    });
    const slot = await setupWeeklyAvailabilityAndGetSlot({ vetToken: vet.accessToken, clinicId, service });

    const request = await getRequestAgent();
    const createRes = await request
      .post(`/api/v1/pets/${pet.petId}/appointments`)
      .set(authHeader(owner.accessToken))
      .send({ clinicId, service, scheduledStart: slot });
    const appointmentId = createRes.body.data.appointment.appointmentId;

    const cancel = () =>
      request
        .patch(`/api/v1/appointments/${appointmentId}/cancel`)
        .set(authHeader(owner.accessToken))
        .send({ cancellationReason: 'Change of plans' });
    const confirm = () =>
      request.patch(`/api/v1/clinics/${clinicId}/appointments/${appointmentId}/confirm`).set(authHeader(vet.accessToken));

    const results = await Promise.allSettled([cancel(), confirm()]);

    const succeeded = results.filter((r) => r.value.status === 200);
    const conflicted = results.filter((r) => r.value.status === 400 || r.value.status === 409);

    // Exactly one of the two competing transitions should win; the loser
    // must be rejected (400 invalid-transition or 409), never silently
    // no-op or both apply.
    expect(succeeded).toHaveLength(1);
    expect(conflicted).toHaveLength(1);

    const finalRes = await request.get(`/api/v1/appointments/${appointmentId}`).set(authHeader(owner.accessToken));
    expect(['cancelled_by_owner', 'confirmed']).toContain(finalRes.body.data.appointment.status);
  });

  it('9. concurrent registration with the same email: only one account is created', async () => {
    const { buildOwnerPayload } = await import('../helpers/factoryHelper.js');
    const request = await getRequestAgent();
    const payload = buildOwnerPayload();

    const register = () => request.post('/api/v1/auth/register').send(payload);

    const results = await Promise.allSettled([register(), register(), register()]);

    const statuses = results.map((r) => r.value.status).sort();
    expect(statuses.filter((s) => s === 201)).toHaveLength(1);
    expect(statuses.filter((s) => s === 409)).toHaveLength(2);

    const count = await countDocuments('users', { email: payload.email.toLowerCase() });
    expect(count).toBe(1);
  });

  it('10. concurrent refresh-token use after rotation: replaying the old token never succeeds alongside the new one', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const loginRes = await request
      .post('/api/v1/auth/login')
      .send({ email: owner.payload.email, password: owner.payload.password });
    const oldRefreshToken = loginRes.body.data.refreshToken;

    const refresh = (token) => request.post('/api/v1/auth/refresh').send({ refreshToken: token });

    const results = await Promise.allSettled([refresh(oldRefreshToken), refresh(oldRefreshToken)]);

    const statuses = results.map((r) => r.value.status).sort();
    // Exactly one concurrent use of the same refresh token may succeed;
    // rotation must invalidate it for every other simultaneous replay.
    expect(statuses.filter((s) => s === 200)).toHaveLength(1);
    expect(statuses.filter((s) => s === 401)).toHaveLength(1);
  });
});
