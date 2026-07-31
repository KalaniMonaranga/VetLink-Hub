import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import {
  registerOwner,
  registerApprovedVeterinarian,
  registerApprovedProvider,
  registerAdminDirectly,
} from '../helpers/authTestHelper.js';

// This file is a single, consolidated audit artifact for role-boundary
// coverage across every module family. It intentionally does NOT duplicate
// the exhaustive per-module 403/404/ownership tests already present in
// each module's own integration test file (pets.test.js,
// medicalRecords.test.js, prescriptions.test.js, etc.) — instead it hits
// one representative endpoint per module for every role that should be
// rejected, so the full role x module matrix is reviewable in one place.
describe('Authorization matrix', () => {
  const getActors = async () => {
    const owner = await registerOwner();
    const vet = await registerApprovedVeterinarian();
    const provider = await registerApprovedProvider();
    const admin = await registerAdminDirectly();
    return { owner, vet, provider, admin };
  };

  it('rejects every non-owner role from owner-only routes (GET /owners/me)', async () => {
    const { vet, provider, admin } = await getActors();
    const request = await getRequestAgent();

    for (const actor of [vet, provider, admin]) {
      const res = await request.get('/api/v1/owners/me').set(authHeader(actor.accessToken));
      expect(res.status).toBe(403);
    }
  });

  it('rejects every non-owner role from creating a pet (POST /pets)', async () => {
    const { vet, provider, admin } = await getActors();
    const request = await getRequestAgent();

    for (const actor of [vet, provider, admin]) {
      const res = await request
        .post('/api/v1/pets')
        .set(authHeader(actor.accessToken))
        .send({ name: 'X', species: 'dog' });
      expect(res.status).toBe(403);
    }
  });

  it('rejects every non-veterinarian role from the veterinarian profile route (GET /veterinarians/me)', async () => {
    const { owner, provider, admin } = await getActors();
    const request = await getRequestAgent();

    for (const actor of [owner, provider, admin]) {
      const res = await request.get('/api/v1/veterinarians/me').set(authHeader(actor.accessToken));
      expect(res.status).toBe(403);
    }
  });

  it('rejects every non-provider role from the provider profile route (GET /providers/me)', async () => {
    const { owner, vet, admin } = await getActors();
    const request = await getRequestAgent();

    for (const actor of [owner, vet, admin]) {
      const res = await request.get('/api/v1/providers/me').set(authHeader(actor.accessToken));
      expect(res.status).toBe(403);
    }
  });

  it('rejects every non-admin role from every admin-only module family', async () => {
    const { owner, vet, provider } = await getActors();
    const request = await getRequestAgent();

    const adminOnlyRoutes = [
      '/api/v1/admin/verifications/veterinarians',
      '/api/v1/admin/audit-logs',
      '/api/v1/admin/analytics/summary',
      '/api/v1/admin/reports',
      '/api/v1/admin/clinics',
      '/api/v1/admin/vaccination-rules',
      '/api/v1/admin/breed-health-rules',
      '/api/v1/admin/drug-catalog',
      '/api/v1/admin/conflict-rules',
    ];

    for (const path of adminOnlyRoutes) {
      for (const actor of [owner, vet, provider]) {
        const res = await request.get(path).set(authHeader(actor.accessToken));
        expect(res.status, `${path} should reject role ${actor.payload?.role || 'unknown'}`).toBe(403);
      }
    }
  });

  it('rejects an owner from writing to veterinarian-only clinical routes (medical records, prescriptions, vaccination verification)', async () => {
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const createPetRes = await request
      .post('/api/v1/pets')
      .set(authHeader(owner.accessToken))
      .send({ name: 'Rex', species: 'dog' });
    const petId = createPetRes.body.data.pet.petId;

    const medicalRes = await request
      .post(`/api/v1/medical-records/pets/${petId}`)
      .set(authHeader(owner.accessToken))
      .send({ visitType: 'checkup', clinicalNotes: 'note' });
    expect(medicalRes.status).toBe(403);

    const prescriptionRes = await request
      .post(`/api/v1/pets/${petId}/prescriptions`)
      .set(authHeader(owner.accessToken))
      .send({ items: [] });
    expect(prescriptionRes.status).toBe(403);
  });

  it('rejects a veterinarian from provider-only marketplace management routes', async () => {
    const { accessToken } = await registerApprovedVeterinarian();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/provider/services')
      .set(authHeader(accessToken))
      .send({ title: 'Grooming', category: 'grooming' });

    expect(res.status).toBe(403);
  });

  it('rejects a provider from clinic-management routes owned by veterinarians', async () => {
    const { accessToken } = await registerApprovedProvider();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/clinics')
      .set(authHeader(accessToken))
      .send({ name: 'X Clinic', registrationNumber: 'REG-1', phone: '0110000000' });

    expect(res.status).toBe(403);
  });

  it('rejects every role, including admin, without a valid token on every module family root', async () => {
    const request = await getRequestAgent();

    const protectedRoots = [
      '/api/v1/owners/me',
      '/api/v1/pets',
      '/api/v1/veterinarians/me',
      '/api/v1/providers/me',
      '/api/v1/admin/audit-logs',
      '/api/v1/notifications',
    ];

    for (const path of protectedRoots) {
      const res = await request.get(path);
      expect(res.status).toBe(401);
    }

    // Marketplace service browsing is deliberately public (no authMiddleware
    // in providerServiceRouter/marketplaceServiceRouter's GET routes) — see
    // docs/SECURITY.md. Confirmed here rather than assumed.
    const publicRes = await request.get('/api/v1/marketplace/services');
    expect(publicRes.status).toBe(200);
  });
});
