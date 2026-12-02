import { getRequestAgent, authHeader } from './requestHelper.js';
import {
  buildOwnerPayload,
  buildVeterinarianPayload,
  buildProviderPayload,
  buildVeterinarianProfilePayload,
  buildSubmittableClinicPayload,
  buildAvailabilityRulePayload,
  buildPetPayload,
  buildServiceListingPayload,
  buildServiceBookingPayload,
} from './factoryHelper.js';

const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
import { User } from '../../src/modules/users/user.model.js';
import { ROLES } from '../../src/shared/constants/roles.js';
import { ACCOUNT_STATUS } from '../../src/shared/constants/statuses.js';

export const registerUser = async (payload) => {
  const request = await getRequestAgent();
  const res = await request.post('/api/v1/auth/register').send(payload);
  return res;
};

export const loginUser = async (email, password) => {
  const request = await getRequestAgent();
  const res = await request.post('/api/v1/auth/login').send({ email, password });
  return res;
};

export const requestPasswordReset = async (email) => {
  const request = await getRequestAgent();
  const res = await request.post('/api/v1/auth/forgot-password').send({ email });
  return res;
};

export const resetPassword = async ({ token, newPassword, confirmPassword }) => {
  const request = await getRequestAgent();
  const res = await request
    .post('/api/v1/auth/reset-password')
    .send({ token, newPassword, confirmPassword: confirmPassword ?? newPassword });
  return res;
};

export const registerOwner = async (overrides = {}) => {
  const payload = buildOwnerPayload(overrides);
  const res = await registerUser(payload);
  return { payload, response: res, accessToken: res.body?.data?.accessToken, user: res.body?.data?.user };
};

export const registerAdminDirectly = async (overrides = {}) => {
  const n = Math.floor(Math.random() * 1_000_000);
  const password = overrides.password || 'AdminSecurePass123';

  const user = await User.create({
    firstName: 'Test',
    lastName: 'Admin',
    email: overrides.email || `test-admin-${n}@vetlinkhub.test`,
    password,
    role: ROLES.ADMIN,
    accountStatus: ACCOUNT_STATUS.ACTIVE,
    ...overrides,
  });

  const loginRes = await loginUser(user.email, password);

  return {
    user,
    accessToken: loginRes.body?.data?.accessToken,
  };
};

export const registerApprovedVeterinarian = async (overrides = {}) => {
  const request = await getRequestAgent();

  const { accessToken: adminToken } = await registerAdminDirectly();

  const payload = buildVeterinarianPayload(overrides);
  const regRes = await registerUser(payload);
  const accessToken = regRes.body?.data?.accessToken;
  const userId = regRes.body?.data?.user?.userId;

  const profilePayload = buildVeterinarianProfilePayload();
  await request
    .patch('/api/v1/veterinarians/me')
    .set(authHeader(accessToken))
    .send(profilePayload);

  await request.post('/api/v1/veterinarians/me/submit').set(authHeader(accessToken));

  const meRes = await request.get('/api/v1/veterinarians/me').set(authHeader(accessToken));
  const veterinarianId = meRes.body?.data?.veterinarian?.veterinarianId;

  await request
    .patch(`/api/v1/admin/verifications/veterinarians/${veterinarianId}/approve`)
    .set(authHeader(adminToken));

  return { payload, accessToken, userId, veterinarianId, adminToken };
};

/**
 * Grants an approved veterinarian active access to a given pet, as its owner.
 * Many clinical modules (medical records, vaccinations, prescriptions)
 * require an active PetAccessGrant before a veterinarian may write records
 * for a pet they do not otherwise own.
 */
export const grantVeterinarianAccessToPet = async ({
  ownerToken,
  petId,
  veterinarianId,
  expiresAt,
}) => {
  const request = await getRequestAgent();

  const res = await request
    .post(`/api/v1/pets/${petId}/veterinarian-access`)
    .set(authHeader(ownerToken))
    .send({
      veterinarianId,
      expiresAt: expiresAt || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    });

  return res;
};

/**
 * Registers an approved veterinarian, creates a clinic they manage, submits
 * it, and has an admin approve it. Returns everything needed to exercise
 * clinic-staff-scoped endpoints (emergency requests, appointments, etc).
 * Accepts clinicOverrides for fields like location/services/emergencyAvailable.
 */
export const registerApprovedClinicWithManager = async (clinicOverrides = {}) => {
  const request = await getRequestAgent();
  const vet = await registerApprovedVeterinarian();

  const createRes = await request
    .post('/api/v1/clinics')
    .set(authHeader(vet.accessToken))
    .send(buildSubmittableClinicPayload(clinicOverrides));
  const clinicId = createRes.body?.data?.clinic?.clinicId;

  await request.post(`/api/v1/clinics/${clinicId}/submit`).set(authHeader(vet.accessToken));

  const { accessToken: adminToken } = await registerAdminDirectly();
  await request.patch(`/api/v1/admin/clinics/${clinicId}/approve`).set(authHeader(adminToken));

  return { vet, clinicId, adminToken, clinic: createRes.body.data.clinic };
};

/**
 * Adds availability rules covering every day of the week for the given
 * clinic/service (as its manager veterinarian), then queries the clinic's
 * public availability endpoint and returns the first open slot's ISO start
 * time. Used to obtain a bookable appointment time without hand-computing
 * the Asia/Colombo slot-generation timezone math in each test.
 */
export const setupWeeklyAvailabilityAndGetSlot = async ({
  vetToken,
  clinicId,
  service = 'general_consultation',
}) => {
  const request = await getRequestAgent();

  for (const dayOfWeek of DAY_NAMES) {
    await request
      .post(`/api/v1/clinics/${clinicId}/availability-rules`)
      .set(authHeader(vetToken))
      .send(buildAvailabilityRulePayload({ dayOfWeek, service }));
  }

  // Widen the query window by a day on each side of "now" so a UTC/local
  // boundary near midnight (the clinic's availability rules and slot
  // generation are evaluated in a local business timezone, not UTC) can
  // never leave the window with zero matching slots. Availability rules
  // above cover every day of the week for the full day, so any date inside
  // this wider window is guaranteed to have open slots.
  const startDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const endDate = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const slotsRes = await request
    .get(`/api/v1/clinics/${clinicId}/availability`)
    .query({ startDate, endDate, service });

  const futureSlots = (slotsRes.body?.data?.slots || []).filter(
    (s) => new Date(s.startAt).getTime() > Date.now()
  );
  const slot = futureSlots[0];
  return slot?.startAt;
};

/**
 * Builds a full marketplace flow up to a COMPLETED service booking: an
 * owner with a pet, an approved provider with a published service listing,
 * a booking that is created, accepted, started, and completed. Used as the
 * prerequisite for review tests, since reviews require a completed booking.
 */
export const setupCompletedServiceBooking = async ({ providerOverrides = {}, listingOverrides = {} } = {}) => {
  const request = await getRequestAgent();

  const owner = await registerOwner();
  const petRes = await request.post('/api/v1/pets').set(authHeader(owner.accessToken)).send(buildPetPayload());
  const pet = petRes.body.data.pet;

  const provider = await registerApprovedProvider(providerOverrides);

  await setupFullWeekProviderAvailability(provider.accessToken);

  const listingRes = await request
    .post('/api/v1/provider/services')
    .set(authHeader(provider.accessToken))
    .send(buildServiceListingPayload(listingOverrides));
  const serviceListingId = listingRes.body.data.listing.serviceListingId;
  await request.patch(`/api/v1/provider/services/${serviceListingId}/publish`).set(authHeader(provider.accessToken));

  const bookingRes = await request
    .post(`/api/v1/pets/${pet.petId}/service-bookings`)
    .set(authHeader(owner.accessToken))
    .send(buildServiceBookingPayload({ serviceListingId }));
  const serviceBookingId = bookingRes.body.data.booking.serviceBookingId;

  await request
    .patch(`/api/v1/provider/service-bookings/${serviceBookingId}/accept`)
    .set(authHeader(provider.accessToken));
  await request
    .patch(`/api/v1/provider/service-bookings/${serviceBookingId}/start`)
    .set(authHeader(provider.accessToken));
  await request
    .patch(`/api/v1/provider/service-bookings/${serviceBookingId}/complete`)
    .set(authHeader(provider.accessToken));

  return { owner, pet, provider, serviceListingId, serviceBookingId };
};

/**
 * Enables all 7 days of the week (00:00-23:50) for a provider so that any
 * requestedStart used in a test — regardless of which day of the week it
 * actually lands on — falls inside an enabled availability window.
 */
export const setupFullWeekProviderAvailability = async (providerToken) => {
  const request = await getRequestAgent();
  const weeklyHours = [
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
    'sunday',
  ].map((dayOfWeek) => ({ dayOfWeek, isEnabled: true, startTime: '00:00', endTime: '23:50' }));

  await request
    .patch('/api/v1/provider/availability/me')
    .set(authHeader(providerToken))
    .send({ weeklyHours });
};

export const registerApprovedProvider = async (overrides = {}) => {
  const request = await getRequestAgent();

  const { accessToken: adminToken } = await registerAdminDirectly();

  const payload = buildProviderPayload(overrides);
  const regRes = await registerUser(payload);
  const accessToken = regRes.body?.data?.accessToken;

  await request
    .patch('/api/v1/providers/me')
    .set(authHeader(accessToken))
    .send({
      businessName: 'Test Business',
      providerType: overrides.providerType || 'grooming',
      phone: '0770000000',
    });

  await request.post('/api/v1/providers/me/submit').set(authHeader(accessToken));

  const meRes = await request.get('/api/v1/providers/me').set(authHeader(accessToken));
  const providerId = meRes.body?.data?.provider?.providerId;

  await request
    .patch(`/api/v1/admin/verifications/providers/${providerId}/approve`)
    .set(authHeader(adminToken));

  return { payload, accessToken, providerId, adminToken };
};
