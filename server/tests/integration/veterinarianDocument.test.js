import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerOwner, registerAdminDirectly } from '../helpers/authTestHelper.js';
import { buildVeterinarianPayload, buildVeterinarianProfilePayload } from '../helpers/factoryHelper.js';
import { registerUser } from '../helpers/authTestHelper.js';
import { MINIMAL_PDF_BUFFER, MINIMAL_PNG_BUFFER } from '../helpers/mediaFixtures.js';

const registerVeterinarianWithoutApproval = async (overrides = {}) => {
  const payload = buildVeterinarianPayload(overrides);
  const regRes = await registerUser(payload);
  return { accessToken: regRes.body?.data?.accessToken, userId: regRes.body?.data?.user?.userId };
};

describe('Veterinarian verification document uploads', () => {
  it('allows a veterinarian to upload a verification document (PDF)', async () => {
    const vet = await registerVeterinarianWithoutApproval();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/veterinarians/me/verification-documents')
      .set(authHeader(vet.accessToken))
      .attach('document', MINIMAL_PDF_BUFFER, { filename: 'license.pdf', contentType: 'application/pdf' });

    expect(res.status).toBe(201);
    expect(res.body.data.document.mediaAssetId).toMatch(/^MDA-\d{6}$/);
  });

  it('rejects uploading a 6th verification document (max 5)', async () => {
    const vet = await registerVeterinarianWithoutApproval();
    const request = await getRequestAgent();

    for (let i = 0; i < 5; i += 1) {
      const res = await request
        .post('/api/v1/veterinarians/me/verification-documents')
        .set(authHeader(vet.accessToken))
        .attach('document', MINIMAL_PDF_BUFFER, { filename: `doc${i}.pdf`, contentType: 'application/pdf' });
      expect(res.status).toBe(201);
    }

    const sixth = await request
      .post('/api/v1/veterinarians/me/verification-documents')
      .set(authHeader(vet.accessToken))
      .attach('document', MINIMAL_PDF_BUFFER, { filename: 'doc6.pdf', contentType: 'application/pdf' });

    expect(sixth.status).toBe(400);
  });

  it('rejects a non-PDF/image document type', async () => {
    const vet = await registerVeterinarianWithoutApproval();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/veterinarians/me/verification-documents')
      .set(authHeader(vet.accessToken))
      .attach('document', Buffer.from('PK\x03\x04fake zip'), { filename: 'archive.zip', contentType: 'application/zip' });

    expect(res.status).toBe(400);
  });

  it('prevents another veterinarian from accessing this veterinarian\'s documents', async () => {
    const vetA = await registerVeterinarianWithoutApproval();
    const vetB = await registerVeterinarianWithoutApproval();
    const request = await getRequestAgent();

    const uploadRes = await request
      .post('/api/v1/veterinarians/me/verification-documents')
      .set(authHeader(vetA.accessToken))
      .attach('document', MINIMAL_PDF_BUFFER, { filename: 'license.pdf', contentType: 'application/pdf' });
    const mediaAssetId = uploadRes.body.data.document.mediaAssetId;

    const accessRes = await request
      .get(`/api/v1/veterinarians/me/verification-documents/${mediaAssetId}/access-url`)
      .set(authHeader(vetB.accessToken));

    expect(accessRes.status).toBe(404);
  });

  it('prevents an owner from accessing veterinarian documents', async () => {
    const vet = await registerVeterinarianWithoutApproval();
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const uploadRes = await request
      .post('/api/v1/veterinarians/me/verification-documents')
      .set(authHeader(vet.accessToken))
      .attach('document', MINIMAL_PDF_BUFFER, { filename: 'license.pdf', contentType: 'application/pdf' });
    const mediaAssetId = uploadRes.body.data.document.mediaAssetId;

    const accessRes = await request
      .get(`/api/v1/veterinarians/me/verification-documents/${mediaAssetId}/access-url`)
      .set(authHeader(owner.accessToken));

    expect(accessRes.status).toBe(403);
  });

  it('allows an admin to request an authorized signed access URL for a veterinarian document', async () => {
    const vet = await registerVeterinarianWithoutApproval();
    const request = await getRequestAgent();

    await request
      .patch('/api/v1/veterinarians/me')
      .set(authHeader(vet.accessToken))
      .send(buildVeterinarianProfilePayload());

    const uploadRes = await request
      .post('/api/v1/veterinarians/me/verification-documents')
      .set(authHeader(vet.accessToken))
      .attach('document', MINIMAL_PDF_BUFFER, { filename: 'license.pdf', contentType: 'application/pdf' });
    const mediaAssetId = uploadRes.body.data.document.mediaAssetId;

    const meRes = await request.get('/api/v1/veterinarians/me').set(authHeader(vet.accessToken));
    const veterinarianId = meRes.body.data.veterinarian.veterinarianId;

    const { accessToken: adminToken } = await registerAdminDirectly();

    const accessRes = await request
      .get(`/api/v1/admin/verifications/veterinarians/${veterinarianId}/documents/${mediaAssetId}/access-url`)
      .set(authHeader(adminToken));

    expect(accessRes.status).toBe(200);
    expect(accessRes.body.data.url).toMatch(/^https:\/\/res\.cloudinary\.com/);
    expect(JSON.stringify(accessRes.body)).not.toMatch(/api_secret|apiSecret/i);
  });

  it('lists document metadata only (no secure URL for authenticated-delivery documents)', async () => {
    const vet = await registerVeterinarianWithoutApproval();
    const request = await getRequestAgent();

    await request
      .post('/api/v1/veterinarians/me/verification-documents')
      .set(authHeader(vet.accessToken))
      .attach('document', MINIMAL_PDF_BUFFER, { filename: 'license.pdf', contentType: 'application/pdf' });

    const listRes = await request
      .get('/api/v1/veterinarians/me/verification-documents')
      .set(authHeader(vet.accessToken));

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.documents).toHaveLength(1);
    expect(listRes.body.data.documents[0].secureUrl).toBeFalsy();
  });

  it('removes a veterinarian verification document', async () => {
    const vet = await registerVeterinarianWithoutApproval();
    const request = await getRequestAgent();

    const uploadRes = await request
      .post('/api/v1/veterinarians/me/verification-documents')
      .set(authHeader(vet.accessToken))
      .attach('document', MINIMAL_PDF_BUFFER, { filename: 'license.pdf', contentType: 'application/pdf' });
    const mediaAssetId = uploadRes.body.data.document.mediaAssetId;

    const removeRes = await request
      .delete(`/api/v1/veterinarians/me/verification-documents/${mediaAssetId}`)
      .set(authHeader(vet.accessToken));

    expect(removeRes.status).toBe(200);

    const listRes = await request
      .get('/api/v1/veterinarians/me/verification-documents')
      .set(authHeader(vet.accessToken));
    expect(listRes.body.data.documents).toHaveLength(0);
  });

  it('prevents removing the last remaining document while the profile is pending review after submission', async () => {
    const vet = await registerVeterinarianWithoutApproval();
    const request = await getRequestAgent();

    await request
      .patch('/api/v1/veterinarians/me')
      .set(authHeader(vet.accessToken))
      .send(buildVeterinarianProfilePayload());

    const uploadRes = await request
      .post('/api/v1/veterinarians/me/verification-documents')
      .set(authHeader(vet.accessToken))
      .attach('document', MINIMAL_PDF_BUFFER, { filename: 'license.pdf', contentType: 'application/pdf' });
    const mediaAssetId = uploadRes.body.data.document.mediaAssetId;

    await request.post('/api/v1/veterinarians/me/submit').set(authHeader(vet.accessToken));

    const removeRes = await request
      .delete(`/api/v1/veterinarians/me/verification-documents/${mediaAssetId}`)
      .set(authHeader(vet.accessToken));

    expect(removeRes.status).toBe(400);
  });

  it('allows removing a document while pending review as long as at least one other remains', async () => {
    const vet = await registerVeterinarianWithoutApproval();
    const request = await getRequestAgent();

    await request
      .patch('/api/v1/veterinarians/me')
      .set(authHeader(vet.accessToken))
      .send(buildVeterinarianProfilePayload());

    const firstUpload = await request
      .post('/api/v1/veterinarians/me/verification-documents')
      .set(authHeader(vet.accessToken))
      .attach('document', MINIMAL_PDF_BUFFER, { filename: 'a.pdf', contentType: 'application/pdf' });
    await request
      .post('/api/v1/veterinarians/me/verification-documents')
      .set(authHeader(vet.accessToken))
      .attach('document', MINIMAL_PDF_BUFFER, { filename: 'b.pdf', contentType: 'application/pdf' });

    await request.post('/api/v1/veterinarians/me/submit').set(authHeader(vet.accessToken));

    const removeRes = await request
      .delete(`/api/v1/veterinarians/me/verification-documents/${firstUpload.body.data.document.mediaAssetId}`)
      .set(authHeader(vet.accessToken));

    expect(removeRes.status).toBe(200);
  });

  it('rejects an image with the wrong extension/content mismatch', async () => {
    const vet = await registerVeterinarianWithoutApproval();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/veterinarians/me/verification-documents')
      .set(authHeader(vet.accessToken))
      .attach('document', MINIMAL_PNG_BUFFER, { filename: 'scan.pdf', contentType: 'application/pdf' });

    expect(res.status).toBe(400);
  });
});
