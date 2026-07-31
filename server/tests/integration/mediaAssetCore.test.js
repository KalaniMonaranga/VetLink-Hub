import { describe, it, expect } from 'vitest';
import { getRequestAgent, authHeader } from '../helpers/requestHelper.js';
import { registerOwner } from '../helpers/authTestHelper.js';
import { buildPetPayload } from '../helpers/factoryHelper.js';
import { MINIMAL_PNG_BUFFER } from '../helpers/mediaFixtures.js';
import { cloudinaryMockState } from '../mocks/cloudinaryMock.js';
import { MediaAsset } from '../../src/modules/media-assets/mediaAsset.model.js';
import { AuditLog } from '../../src/modules/audit-logs/auditLog.model.js';

const createPetForOwner = async (ownerToken) => {
  const request = await getRequestAgent();
  const res = await request.post('/api/v1/pets').set(authHeader(ownerToken)).send(buildPetPayload());
  return res.body.data.pet;
};

describe('MediaAsset core behavior', () => {
  it('rejects attempts to submit protected photo fields directly via the pet update endpoint', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    const res = await request
      .patch(`/api/v1/pets/${pet.petId}`)
      .set(authHeader(owner.accessToken))
      .send({ photo: { url: 'https://evil.example.com/x.png', publicId: 'not-a-real-asset' } });

    expect(res.status).toBe(403);
  });

  it('marks the old asset pending_deletion when Cloudinary deletion fails during replacement', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    await request
      .post(`/api/v1/pets/${pet.petId}/photo`)
      .set(authHeader(owner.accessToken))
      .attach('photo', MINIMAL_PNG_BUFFER, { filename: 'a.png', contentType: 'image/png' });

    cloudinaryMockState.failNextDestroy = true;

    const replaceRes = await request
      .post(`/api/v1/pets/${pet.petId}/photo`)
      .set(authHeader(owner.accessToken))
      .attach('photo', MINIMAL_PNG_BUFFER, { filename: 'b.png', contentType: 'image/png' });

    expect(replaceRes.status).toBe(200);

    const pendingAssets = await MediaAsset.find({ deletionStatus: 'pending_deletion' });
    expect(pendingAssets.length).toBe(1);
  });

  it('records an audit log entry for an upload with only safe metadata (no file bytes, no secrets)', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    await request
      .post(`/api/v1/pets/${pet.petId}/photo`)
      .set(authHeader(owner.accessToken))
      .attach('photo', MINIMAL_PNG_BUFFER, { filename: 'a.png', contentType: 'image/png' });

    const logs = await AuditLog.find({ entityType: 'media_asset', action: 'upload' });
    expect(logs.length).toBeGreaterThan(0);

    const serialized = JSON.stringify(logs[0]);
    expect(serialized).not.toMatch(/api_secret|apiSecret|CLOUDINARY_API_SECRET/i);
  });

  it('never returns a raw Cloudinary-shaped error object to the client on upload failure', async () => {
    const owner = await registerOwner();
    const pet = await createPetForOwner(owner.accessToken);
    const request = await getRequestAgent();

    cloudinaryMockState.failNextUpload = true;

    const res = await request
      .post(`/api/v1/pets/${pet.petId}/photo`)
      .set(authHeader(owner.accessToken))
      .attach('photo', MINIMAL_PNG_BUFFER, { filename: 'a.png', contentType: 'image/png' });

    expect(res.status).toBe(500);
    expect(res.body.message).not.toMatch(/Simulated Cloudinary/);
    expect(res.body).not.toHaveProperty('http_code');
  });
});
