import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerOwner, registerAdminDirectly, registerUser } from '../helpers/authTestHelper.js';
import { buildProviderPayload } from '../helpers/factoryHelper.js';
import { MINIMAL_PDF_BUFFER } from '../helpers/mediaFixtures.js';

const registerProviderWithoutApproval = async (overrides = {}) => {
  const payload = buildProviderPayload(overrides);
  const regRes = await registerUser(payload);
  return { accessToken: regRes.body?.data?.accessToken };
};

describe('Provider verification document uploads', () => {
  it('allows a provider to upload a verification document', async () => {
    const provider = await registerProviderWithoutApproval();
    const request = await getRequestAgent();

    const res = await request
      .post('/api/v1/providers/me/verification-documents')
      .set(authHeader(provider.accessToken))
      .attach('document', MINIMAL_PDF_BUFFER, { filename: 'business-license.pdf', contentType: 'application/pdf' });

    expect(res.status).toBe(201);
    expect(res.body.data.document.mediaAssetId).toMatch(/^MDA-\d{6}$/);
  });

  it('rejects uploading a 6th verification document (max 5)', async () => {
    const provider = await registerProviderWithoutApproval();
    const request = await getRequestAgent();

    for (let i = 0; i < 5; i += 1) {
      const res = await request
        .post('/api/v1/providers/me/verification-documents')
        .set(authHeader(provider.accessToken))
        .attach('document', MINIMAL_PDF_BUFFER, { filename: `doc${i}.pdf`, contentType: 'application/pdf' });
      expect(res.status).toBe(201);
    }

    const sixth = await request
      .post('/api/v1/providers/me/verification-documents')
      .set(authHeader(provider.accessToken))
      .attach('document', MINIMAL_PDF_BUFFER, { filename: 'doc6.pdf', contentType: 'application/pdf' });

    expect(sixth.status).toBe(400);
  });

  it('prevents another provider from accessing this provider\'s documents', async () => {
    const providerA = await registerProviderWithoutApproval();
    const providerB = await registerProviderWithoutApproval();
    const request = await getRequestAgent();

    const uploadRes = await request
      .post('/api/v1/providers/me/verification-documents')
      .set(authHeader(providerA.accessToken))
      .attach('document', MINIMAL_PDF_BUFFER, { filename: 'license.pdf', contentType: 'application/pdf' });
    const mediaAssetId = uploadRes.body.data.document.mediaAssetId;

    const accessRes = await request
      .get(`/api/v1/providers/me/verification-documents/${mediaAssetId}/access-url`)
      .set(authHeader(providerB.accessToken));

    expect(accessRes.status).toBe(404);
  });

  it('prevents an owner from accessing provider documents', async () => {
    const provider = await registerProviderWithoutApproval();
    const owner = await registerOwner();
    const request = await getRequestAgent();

    const uploadRes = await request
      .post('/api/v1/providers/me/verification-documents')
      .set(authHeader(provider.accessToken))
      .attach('document', MINIMAL_PDF_BUFFER, { filename: 'license.pdf', contentType: 'application/pdf' });
    const mediaAssetId = uploadRes.body.data.document.mediaAssetId;

    const accessRes = await request
      .get(`/api/v1/providers/me/verification-documents/${mediaAssetId}/access-url`)
      .set(authHeader(owner.accessToken));

    expect(accessRes.status).toBe(403);
  });

  it('allows an admin to request a signed access URL for a provider document', async () => {
    const provider = await registerProviderWithoutApproval();
    const request = await getRequestAgent();

    await request
      .patch('/api/v1/providers/me')
      .set(authHeader(provider.accessToken))
      .send({ businessName: 'Test Business', providerType: 'grooming', phone: '0770000000' });

    const uploadRes = await request
      .post('/api/v1/providers/me/verification-documents')
      .set(authHeader(provider.accessToken))
      .attach('document', MINIMAL_PDF_BUFFER, { filename: 'license.pdf', contentType: 'application/pdf' });
    const mediaAssetId = uploadRes.body.data.document.mediaAssetId;

    const meRes = await request.get('/api/v1/providers/me').set(authHeader(provider.accessToken));
    const providerId = meRes.body.data.provider.providerId;

    const { accessToken: adminToken } = await registerAdminDirectly();

    const accessRes = await request
      .get(`/api/v1/admin/verifications/providers/${providerId}/documents/${mediaAssetId}/access-url`)
      .set(authHeader(adminToken));

    expect(accessRes.status).toBe(200);
    expect(accessRes.body.data.url).toMatch(/^https:\/\/res\.cloudinary\.com/);
  });

  it('removes a provider verification document', async () => {
    const provider = await registerProviderWithoutApproval();
    const request = await getRequestAgent();

    const uploadRes = await request
      .post('/api/v1/providers/me/verification-documents')
      .set(authHeader(provider.accessToken))
      .attach('document', MINIMAL_PDF_BUFFER, { filename: 'license.pdf', contentType: 'application/pdf' });
    const mediaAssetId = uploadRes.body.data.document.mediaAssetId;

    const removeRes = await request
      .delete(`/api/v1/providers/me/verification-documents/${mediaAssetId}`)
      .set(authHeader(provider.accessToken));

    expect(removeRes.status).toBe(200);
  });
});
