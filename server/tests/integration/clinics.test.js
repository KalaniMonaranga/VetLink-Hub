import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerOwner, registerApprovedVeterinarian, registerAdminDirectly } from '../helpers/authTestHelper.js';
import { buildClinicPayload, buildSubmittableClinicPayload } from '../helpers/factoryHelper.js';

const createClinic = async (vetToken, overrides = {}) => {
  const request = await getRequestAgent();
  return request.post('/api/v1/clinics').set(authHeader(vetToken)).send(buildClinicPayload(overrides));
};

const createSubmittableClinic = async (vetToken, overrides = {}) => {
  const request = await getRequestAgent();
  return request
    .post('/api/v1/clinics')
    .set(authHeader(vetToken))
    .send(buildSubmittableClinicPayload(overrides));
};

const approveClinicAsAdmin = async (clinicId) => {
  const { accessToken: adminToken } = await registerAdminDirectly();
  const request = await getRequestAgent();
  await request.patch(`/api/v1/admin/clinics/${clinicId}/approve`).set(authHeader(adminToken));
  return adminToken;
};

describe('Clinics - Registration & Management', () => {
  it('creates a clinic and makes the creating veterinarian its manager', async () => {
    const vet = await registerApprovedVeterinarian();

    const res = await createClinic(vet.accessToken);

    expect(res.status).toBe(201);
    expect(res.body.data.clinic.clinicId).toMatch(/^CLI-\d{6}$/);
    expect(res.body.data.clinic.verificationStatus).toBe('pending');
  });

  it('rejects clinic creation with a missing name', async () => {
    const vet = await registerApprovedVeterinarian();

    const res = await createClinic(vet.accessToken, { name: '' });

    expect(res.status).toBe(400);
  });

  it('rejects duplicate registration numbers', async () => {
    const vet1 = await registerApprovedVeterinarian();
    const vet2 = await registerApprovedVeterinarian();

    const first = await createClinic(vet1.accessToken, { registrationNumber: 'DUPLICATE-REG-1' });
    expect(first.status).toBe(201);

    const second = await createClinic(vet2.accessToken, { registrationNumber: 'DUPLICATE-REG-1' });
    expect(second.status).toBe(409);
  });

  it('returns 401 without authentication', async () => {
    const request = await getRequestAgent();

    const res = await request.post('/api/v1/clinics').send(buildClinicPayload());

    expect(res.status).toBe(401);
  });

  it('returns 403 when an owner attempts to create a clinic', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const res = await request.post('/api/v1/clinics').set(authHeader(owner.accessToken)).send(buildClinicPayload());

    expect(res.status).toBe(403);
  });

  it('lists clinics the veterinarian manages/staffs', async () => {
    const vet = await registerApprovedVeterinarian();
    const createRes = await createClinic(vet.accessToken);
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/clinics/me').set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.clinics.map((c) => c.clinicId)).toContain(createRes.body.data.clinic.clinicId);
  });

  it('lets clinic staff view management details', async () => {
    const vet = await registerApprovedVeterinarian();
    const createRes = await createClinic(vet.accessToken);
    const clinicId = createRes.body.data.clinic.clinicId;
    const request = await getRequestAgent();

    const res = await request.get(`/api/v1/clinics/${clinicId}/manage`).set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.clinic.clinicId).toBe(clinicId);
  });

  it('returns 403 when a non-staff veterinarian tries to manage a clinic', async () => {
    const vet1 = await registerApprovedVeterinarian();
    const vet2 = await registerApprovedVeterinarian();
    const createRes = await createClinic(vet1.accessToken);
    const clinicId = createRes.body.data.clinic.clinicId;
    const request = await getRequestAgent();

    const res = await request.get(`/api/v1/clinics/${clinicId}/manage`).set(authHeader(vet2.accessToken));

    expect(res.status).toBe(403);
  });

  it('updates clinic fields for staff', async () => {
    const vet = await registerApprovedVeterinarian();
    const createRes = await createClinic(vet.accessToken);
    const clinicId = createRes.body.data.clinic.clinicId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}`)
      .set(authHeader(vet.accessToken))
      .send({ description: 'A great clinic' });

    expect(res.status).toBe(200);
    expect(res.body.data.clinic.description).toBe('A great clinic');
  });

  it('rejects updates attempting to modify protected fields', async () => {
    const vet = await registerApprovedVeterinarian();
    const createRes = await createClinic(vet.accessToken);
    const clinicId = createRes.body.data.clinic.clinicId;
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/clinics/${clinicId}`)
      .set(authHeader(vet.accessToken))
      .send({ verificationStatus: 'approved' });

    expect(res.status).toBe(403);
  });

  it('rejects submission of a clinic missing required fields (location/services/species)', async () => {
    const vet = await registerApprovedVeterinarian();
    const createRes = await createClinic(vet.accessToken);
    const clinicId = createRes.body.data.clinic.clinicId;
    const request = await getRequestAgent();

    const res = await request.post(`/api/v1/clinics/${clinicId}/submit`).set(authHeader(vet.accessToken));

    expect(res.status).toBe(400);
  });

  it('submits a complete clinic profile for review', async () => {
    const vet = await registerApprovedVeterinarian();
    const createRes = await createSubmittableClinic(vet.accessToken);
    const clinicId = createRes.body.data.clinic.clinicId;
    const request = await getRequestAgent();

    const res = await request.post(`/api/v1/clinics/${clinicId}/submit`).set(authHeader(vet.accessToken));

    expect(res.status).toBe(200);
    expect(res.body.data.clinic.submittedAt).toBeTypeOf('string');
  });

  it('returns 404 for a nonexistent clinicId on public lookup', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/clinics/CLI-999999');

    expect(res.status).toBe(404);
  });

  it('hides an unapproved clinic from the public endpoint', async () => {
    const vet = await registerApprovedVeterinarian();
    const createRes = await createClinic(vet.accessToken);
    const clinicId = createRes.body.data.clinic.clinicId;
    const request = await getRequestAgent();

    const res = await request.get(`/api/v1/clinics/${clinicId}`);

    expect(res.status).toBe(404);
  });

  it('exposes an approved clinic on the public endpoint without sensitive fields', async () => {
    const vet = await registerApprovedVeterinarian();
    const createRes = await createSubmittableClinic(vet.accessToken);
    const clinicId = createRes.body.data.clinic.clinicId;
    const request = await getRequestAgent();

    await request.post(`/api/v1/clinics/${clinicId}/submit`).set(authHeader(vet.accessToken));
    await approveClinicAsAdmin(clinicId);

    const res = await request.get(`/api/v1/clinics/${clinicId}`);

    expect(res.status).toBe(200);
    expect(res.body.data.clinic.clinicId).toBe(clinicId);
    expect(res.body.data.clinic.registrationNumber).toBeUndefined();
    expect(res.body.data.clinic.createdBy).toBeUndefined();
  });
});

describe('Clinics - Admin Verification', () => {
  it('lists pending clinics for an admin', async () => {
    const vet = await registerApprovedVeterinarian();
    const createRes = await createSubmittableClinic(vet.accessToken);
    const clinicId = createRes.body.data.clinic.clinicId;
    const request = await getRequestAgent();
    await request.post(`/api/v1/clinics/${clinicId}/submit`).set(authHeader(vet.accessToken));

    const { accessToken: adminToken } = await registerAdminDirectly();
    const res = await request.get('/api/v1/admin/clinics/pending').set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.clinics.some((c) => c.clinicId === clinicId)).toBe(true);
  });

  it('approves a clinic', async () => {
    const vet = await registerApprovedVeterinarian();
    const createRes = await createSubmittableClinic(vet.accessToken);
    const clinicId = createRes.body.data.clinic.clinicId;
    const request = await getRequestAgent();
    await request.post(`/api/v1/clinics/${clinicId}/submit`).set(authHeader(vet.accessToken));

    const { accessToken: adminToken } = await registerAdminDirectly();
    const res = await request.patch(`/api/v1/admin/clinics/${clinicId}/approve`).set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.clinic.verificationStatus).toBe('approved');
  });

  it('rejects a clinic with a reason', async () => {
    const vet = await registerApprovedVeterinarian();
    const createRes = await createSubmittableClinic(vet.accessToken);
    const clinicId = createRes.body.data.clinic.clinicId;
    const request = await getRequestAgent();
    await request.post(`/api/v1/clinics/${clinicId}/submit`).set(authHeader(vet.accessToken));

    const { accessToken: adminToken } = await registerAdminDirectly();
    const res = await request
      .patch(`/api/v1/admin/clinics/${clinicId}/reject`)
      .set(authHeader(adminToken))
      .send({ rejectionReason: 'Missing documentation' });

    expect(res.status).toBe(200);
    expect(res.body.data.clinic.verificationStatus).toBe('rejected');
  });

  it('rejects rejection requests missing a rejectionReason', async () => {
    const vet = await registerApprovedVeterinarian();
    const createRes = await createSubmittableClinic(vet.accessToken);
    const clinicId = createRes.body.data.clinic.clinicId;
    const request = await getRequestAgent();
    await request.post(`/api/v1/clinics/${clinicId}/submit`).set(authHeader(vet.accessToken));

    const { accessToken: adminToken } = await registerAdminDirectly();
    const res = await request.patch(`/api/v1/admin/clinics/${clinicId}/reject`).set(authHeader(adminToken)).send({});

    expect(res.status).toBe(400);
  });

  it('suspends an approved clinic and marks it temporarily closed', async () => {
    const vet = await registerApprovedVeterinarian();
    const createRes = await createSubmittableClinic(vet.accessToken);
    const clinicId = createRes.body.data.clinic.clinicId;
    const request = await getRequestAgent();
    await request.post(`/api/v1/clinics/${clinicId}/submit`).set(authHeader(vet.accessToken));
    const adminToken = await approveClinicAsAdmin(clinicId);

    const res = await request.patch(`/api/v1/admin/clinics/${clinicId}/suspend`).set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.clinic.verificationStatus).toBe('suspended');
    expect(res.body.data.clinic.operationalStatus).toBe('temporarily_closed');
  });

  it('reactivates a suspended clinic', async () => {
    const vet = await registerApprovedVeterinarian();
    const createRes = await createSubmittableClinic(vet.accessToken);
    const clinicId = createRes.body.data.clinic.clinicId;
    const request = await getRequestAgent();
    await request.post(`/api/v1/clinics/${clinicId}/submit`).set(authHeader(vet.accessToken));
    const adminToken = await approveClinicAsAdmin(clinicId);
    await request.patch(`/api/v1/admin/clinics/${clinicId}/suspend`).set(authHeader(adminToken));

    const res = await request.patch(`/api/v1/admin/clinics/${clinicId}/reactivate`).set(authHeader(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.clinic.verificationStatus).toBe('approved');
  });

  it('returns 404 for a nonexistent clinicId on admin lookup', async () => {
    const { accessToken: adminToken } = await registerAdminDirectly();
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/clinics/CLI-999999').set(authHeader(adminToken));

    expect(res.status).toBe(404);
  });

  it('returns 403 when a veterinarian attempts to approve a clinic', async () => {
    const vet = await registerApprovedVeterinarian();
    const createRes = await createSubmittableClinic(vet.accessToken);
    const clinicId = createRes.body.data.clinic.clinicId;
    const request = await getRequestAgent();

    const res = await request.patch(`/api/v1/admin/clinics/${clinicId}/approve`).set(authHeader(vet.accessToken));

    expect(res.status).toBe(403);
  });

  it('returns 401 without authentication for admin clinic listing', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/admin/clinics/pending');

    expect(res.status).toBe(401);
  });
});

describe('Clinics - Nearby Search', () => {
  it('finds an approved clinic near given coordinates', async () => {
    const vet = await registerApprovedVeterinarian();
    const createRes = await createSubmittableClinic(vet.accessToken, {
      location: { type: 'Point', coordinates: [79.8612, 6.9271] },
    });
    const clinicId = createRes.body.data.clinic.clinicId;
    const request = await getRequestAgent();
    await request.post(`/api/v1/clinics/${clinicId}/submit`).set(authHeader(vet.accessToken));
    await approveClinicAsAdmin(clinicId);

    const res = await request.get('/api/v1/clinics/nearby').query({ latitude: 6.9271, longitude: 79.8612 });

    expect(res.status).toBe(200);
    expect(res.body.data.clinics.some((c) => c.clinicId === clinicId)).toBe(true);
  });

  it('rejects a nearby search with an invalid latitude', async () => {
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/clinics/nearby').query({ latitude: 999, longitude: 79.8612 });

    expect(res.status).toBe(400);
  });

  it('excludes unapproved clinics from nearby search results', async () => {
    const vet = await registerApprovedVeterinarian();
    const createRes = await createSubmittableClinic(vet.accessToken, {
      location: { type: 'Point', coordinates: [79.8612, 6.9271] },
    });
    const clinicId = createRes.body.data.clinic.clinicId;
    const request = await getRequestAgent();

    const res = await request.get('/api/v1/clinics/nearby').query({ latitude: 6.9271, longitude: 79.8612 });

    expect(res.status).toBe(200);
    expect(res.body.data.clinics.some((c) => c.clinicId === clinicId)).toBe(false);
  });
});
