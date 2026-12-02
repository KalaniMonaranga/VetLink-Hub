import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerApprovedClinicWithManager, registerAdminDirectly } from '../helpers/authTestHelper.js';

const GAMPAHA = { latitude: 7.0873, longitude: 79.9933 };
const NEAR_GAMPAHA = [79.9933, 7.0873];
const FAR_FROM_GAMPAHA = [80.7718, 7.8731]; // roughly 100km+ away

describe('Nearby Clinic Search - GET /api/v1/clinics/nearby', () => {
  it('finds an approved clinic near the given coordinates and returns the documented fields', async () => {
    const { clinicId } = await registerApprovedClinicWithManager({
      name: 'Gampaha Veterinary Clinic',
      location: { type: 'Point', coordinates: NEAR_GAMPAHA },
      emergencyAvailable: true,
    });
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/clinics/nearby').query({ ...GAMPAHA, radiusKm: 25 });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const found = res.body.data.clinics.find((c) => c.clinicId === clinicId);
    expect(found).toBeDefined();
    expect(found).toMatchObject({
      clinicId,
      name: 'Gampaha Veterinary Clinic',
      emergencyAvailable: true,
      operationalStatus: 'open',
      capacityStatus: 'available',
    });
    expect(found.location).toEqual({ type: 'Point', coordinates: NEAR_GAMPAHA });
    expect(typeof found.distanceKm).toBe('number');
    expect(found.address).toEqual(expect.objectContaining({}));
  });

  it('is publicly accessible without authentication', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/clinics/nearby').query(GAMPAHA);

    expect(res.status).toBe(200);
  });

  it('rejects a request with a missing latitude', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/clinics/nearby').query({ longitude: 79.9933 });

    expect(res.status).toBe(400);
  });

  it('rejects a request with a missing longitude', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/clinics/nearby').query({ latitude: 7.0873 });

    expect(res.status).toBe(400);
  });

  it('rejects an invalid latitude', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/clinics/nearby').query({ latitude: 999, longitude: 79.9933 });

    expect(res.status).toBe(400);
  });

  it('rejects an invalid longitude', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/clinics/nearby').query({ latitude: 7.0873, longitude: -200 });

    expect(res.status).toBe(400);
  });

  it('rejects a radius above the 100km maximum', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/clinics/nearby').query({ ...GAMPAHA, radiusKm: 101 });

    expect(res.status).toBe(400);
  });

  it('rejects a radius of zero or below', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/clinics/nearby').query({ ...GAMPAHA, radiusKm: 0 });

    expect(res.status).toBe(400);
  });

  it('returns an empty list when no clinics are within range', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/clinics/nearby').query({
      latitude: 1.3521,
      longitude: 103.8198, // Singapore - nowhere near any seeded test clinic
      radiusKm: 5,
    });

    expect(res.status).toBe(200);
    expect(res.body.data.clinics).toEqual([]);
  });

  it('sorts results from nearest to farthest', async () => {
    const far = await registerApprovedClinicWithManager({
      name: 'Far Clinic',
      location: { type: 'Point', coordinates: [80.2, 7.3] },
    });
    const near = await registerApprovedClinicWithManager({
      name: 'Near Clinic',
      location: { type: 'Point', coordinates: [79.995, 7.088] },
    });
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/clinics/nearby').query({ ...GAMPAHA, radiusKm: 100 });

    const ids = res.body.data.clinics.map((c) => c.clinicId);
    const nearIndex = ids.indexOf(near.clinicId);
    const farIndex = ids.indexOf(far.clinicId);
    expect(nearIndex).toBeGreaterThanOrEqual(0);
    expect(farIndex).toBeGreaterThanOrEqual(0);
    expect(nearIndex).toBeLessThan(farIndex);

    for (let i = 1; i < res.body.data.clinics.length; i += 1) {
      expect(res.body.data.clinics[i].distanceKm).toBeGreaterThanOrEqual(
        res.body.data.clinics[i - 1].distanceKm
      );
    }
  });

  it('excludes a pending (not yet approved) clinic', async () => {
    const request = await getRequestAgent();
    const vet = (await registerApprovedClinicWithManager()).vet;

    const createRes = await request
      .post('/api/v1/clinics')
      .set(authHeader(vet.accessToken))
      .send({
        name: 'Pending Clinic',
        registrationNumber: `PENDING-REG-${Date.now()}`,
        location: { type: 'Point', coordinates: NEAR_GAMPAHA },
        services: ['general_consultation'],
        supportedSpecies: ['dog'],
      });
    const pendingClinicId = createRes.body.data.clinic.clinicId;
    await request.post(`/api/v1/clinics/${pendingClinicId}/submit`).set(authHeader(vet.accessToken));

    const res = await request.get('/api/v1/clinics/nearby').query(GAMPAHA);

    expect(res.body.data.clinics.some((c) => c.clinicId === pendingClinicId)).toBe(false);
  });

  it('excludes a rejected clinic', async () => {
    const request = await getRequestAgent();
    const { vet } = await registerApprovedClinicWithManager();

    const createRes = await request
      .post('/api/v1/clinics')
      .set(authHeader(vet.accessToken))
      .send({
        name: 'Rejected Clinic',
        registrationNumber: `REJECTED-REG-${Date.now()}`,
        location: { type: 'Point', coordinates: NEAR_GAMPAHA },
        services: ['general_consultation'],
        supportedSpecies: ['dog'],
      });
    const rejectedClinicId = createRes.body.data.clinic.clinicId;
    await request.post(`/api/v1/clinics/${rejectedClinicId}/submit`).set(authHeader(vet.accessToken));

    const { accessToken: adminToken } = await registerAdminDirectly();
    await request
      .patch(`/api/v1/admin/clinics/${rejectedClinicId}/reject`)
      .set(authHeader(adminToken))
      .send({ rejectionReason: 'Incomplete documentation' });

    const res = await request.get('/api/v1/clinics/nearby').query(GAMPAHA);

    expect(res.body.data.clinics.some((c) => c.clinicId === rejectedClinicId)).toBe(false);
  });

  it('excludes a suspended clinic', async () => {
    const { clinicId } = await registerApprovedClinicWithManager({
      location: { type: 'Point', coordinates: NEAR_GAMPAHA },
    });
    const request = await getRequestAgent();
    const { accessToken: adminToken } = await registerAdminDirectly();

    await request.patch(`/api/v1/admin/clinics/${clinicId}/suspend`).set(authHeader(adminToken));

    const res = await request.get('/api/v1/clinics/nearby').query(GAMPAHA);

    expect(res.body.data.clinics.some((c) => c.clinicId === clinicId)).toBe(false);
  });

  it('excludes an inactive clinic', async () => {
    const { clinicId } = await registerApprovedClinicWithManager({
      location: { type: 'Point', coordinates: NEAR_GAMPAHA },
    });
    const { Clinic } = await import('../../src/modules/clinics/clinic.model.js');
    await Clinic.updateOne({ clinicId }, { isActive: false });
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/clinics/nearby').query(GAMPAHA);

    expect(res.body.data.clinics.some((c) => c.clinicId === clinicId)).toBe(false);
  });

  it('excludes a clinic without valid coordinates', async () => {
    const request = await getRequestAgent();
    const { vet } = await registerApprovedClinicWithManager();

    const createRes = await request
      .post('/api/v1/clinics')
      .set(authHeader(vet.accessToken))
      .send({
        name: 'No Location Clinic',
        registrationNumber: `NOLOC-REG-${Date.now()}`,
        services: ['general_consultation'],
        supportedSpecies: ['dog'],
      });
    const noLocationClinicId = createRes.body.data.clinic.clinicId;

    const { accessToken: adminToken } = await registerAdminDirectly();
    await request.patch(`/api/v1/admin/clinics/${noLocationClinicId}/approve`).set(authHeader(adminToken));

    const res = await request.get('/api/v1/clinics/nearby').query(GAMPAHA);

    expect(res.body.data.clinics.some((c) => c.clinicId === noLocationClinicId)).toBe(false);
  });

  it('excludes clinics outside the search radius', async () => {
    const { clinicId } = await registerApprovedClinicWithManager({
      location: { type: 'Point', coordinates: FAR_FROM_GAMPAHA },
    });
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/clinics/nearby').query({ ...GAMPAHA, radiusKm: 5 });

    expect(res.body.data.clinics.some((c) => c.clinicId === clinicId)).toBe(false);
  });

  it('filters to emergency-available clinics only when requested', async () => {
    const emergencyClinic = await registerApprovedClinicWithManager({
      location: { type: 'Point', coordinates: NEAR_GAMPAHA },
      emergencyAvailable: true,
    });
    const nonEmergencyClinic = await registerApprovedClinicWithManager({
      location: { type: 'Point', coordinates: NEAR_GAMPAHA },
      emergencyAvailable: false,
    });
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/clinics/nearby')
      .query({ ...GAMPAHA, radiusKm: 25, emergencyAvailable: 'true' });

    const ids = res.body.data.clinics.map((c) => c.clinicId);
    expect(ids).toContain(emergencyClinic.clinicId);
    expect(ids).not.toContain(nonEmergencyClinic.clinicId);
  });

  it('filters to 24-hour clinics only when requested', async () => {
    const roundTheClockClinic = await registerApprovedClinicWithManager({
      location: { type: 'Point', coordinates: NEAR_GAMPAHA },
      is24Hours: true,
    });
    const regularClinic = await registerApprovedClinicWithManager({
      location: { type: 'Point', coordinates: NEAR_GAMPAHA },
      is24Hours: false,
    });
    const request = await getRequestAgent();

    const res = await request
      .get('/api/v1/clinics/nearby')
      .query({ ...GAMPAHA, radiusKm: 25, is24Hours: 'true' });

    const ids = res.body.data.clinics.map((c) => c.clinicId);
    expect(ids).toContain(roundTheClockClinic.clinicId);
    expect(ids).not.toContain(regularClinic.clinicId);
  });
});
