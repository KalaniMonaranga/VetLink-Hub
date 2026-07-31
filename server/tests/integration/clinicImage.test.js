import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerApprovedClinicWithManager, registerApprovedVeterinarian } from '../helpers/authTestHelper.js';
import { MINIMAL_PNG_BUFFER, MINIMAL_JPEG_BUFFER } from '../helpers/mediaFixtures.js';

describe('Clinic image uploads', () => {
  it('allows the clinic manager to upload a clinic image', async () => {
    const { vet, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/clinics/${clinicId}/images`)
      .set(authHeader(vet.accessToken))
      .attach('image', MINIMAL_PNG_BUFFER, { filename: 'clinic.png', contentType: 'image/png' });

    expect(res.status).toBe(201);
    expect(res.body.data.image.isPrimary).toBe(true);
  });

  it('rejects an unauthorized (non-staff) veterinarian from uploading a clinic image', async () => {
    const { clinicId } = await registerApprovedClinicWithManager();
    const otherVet = await registerApprovedVeterinarian();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/clinics/${clinicId}/images`)
      .set(authHeader(otherVet.accessToken))
      .attach('image', MINIMAL_PNG_BUFFER, { filename: 'clinic.png', contentType: 'image/png' });

    expect(res.status).toBe(403);
  });

  it('allows an admin to upload/moderate a clinic image', async () => {
    const { clinicId, adminToken } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    const res = await request
      .post(`/api/v1/clinics/${clinicId}/images`)
      .set(authHeader(adminToken))
      .attach('image', MINIMAL_PNG_BUFFER, { filename: 'clinic.png', contentType: 'image/png' });

    expect(res.status).toBe(201);
  });

  it('enforces exactly one primary clinic image', async () => {
    const { vet, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    const first = await request
      .post(`/api/v1/clinics/${clinicId}/images`)
      .set(authHeader(vet.accessToken))
      .attach('image', MINIMAL_PNG_BUFFER, { filename: 'a.png', contentType: 'image/png' });
    const second = await request
      .post(`/api/v1/clinics/${clinicId}/images`)
      .set(authHeader(vet.accessToken))
      .attach('image', MINIMAL_JPEG_BUFFER, { filename: 'b.jpg', contentType: 'image/jpeg' });

    expect(first.body.data.image.isPrimary).toBe(true);
    expect(second.body.data.image.isPrimary).toBe(false);

    const setPrimaryRes = await request
      .patch(`/api/v1/clinics/${clinicId}/images/${second.body.data.image.mediaAssetId}/primary`)
      .set(authHeader(vet.accessToken));
    expect(setPrimaryRes.status).toBe(200);

    const listRes = await request.get(`/api/v1/clinics/${clinicId}/images`);
    const primaryCount = listRes.body.data.images.filter((img) => img.isPrimary).length;
    expect(primaryCount).toBe(1);
    expect(listRes.body.data.images.find((img) => img.isPrimary).mediaAssetId).toBe(
      second.body.data.image.mediaAssetId
    );
  });

  it('public users can list active clinic images without authentication', async () => {
    const { vet, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    await request
      .post(`/api/v1/clinics/${clinicId}/images`)
      .set(authHeader(vet.accessToken))
      .attach('image', MINIMAL_PNG_BUFFER, { filename: 'clinic.png', contentType: 'image/png' });

    const publicRes = await request.get(`/api/v1/clinics/${clinicId}/images`);
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.data.images).toHaveLength(1);
    expect(publicRes.body.data.images[0].secureUrl).toMatch(/^https:\/\/res\.cloudinary\.com/);
  });

  it('rejects uploading an 11th active clinic image (max 10)', async () => {
    const { vet, clinicId } = await registerApprovedClinicWithManager();
    const request = await getRequestAgent();

    for (let i = 0; i < 10; i += 1) {
      const res = await request
        .post(`/api/v1/clinics/${clinicId}/images`)
        .set(authHeader(vet.accessToken))
        .attach('image', MINIMAL_PNG_BUFFER, { filename: `img${i}.png`, contentType: 'image/png' });
      expect(res.status).toBe(201);
    }

    const eleventh = await request
      .post(`/api/v1/clinics/${clinicId}/images`)
      .set(authHeader(vet.accessToken))
      .attach('image', MINIMAL_PNG_BUFFER, { filename: 'img10.png', contentType: 'image/png' });

    expect(eleventh.status).toBe(400);
  });
});
