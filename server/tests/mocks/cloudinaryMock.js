import { vi } from 'vitest';

// A stateful in-memory fake of the subset of the Cloudinary v2 SDK this
// project actually calls (config, uploader.upload_stream, uploader.destroy,
// utils.private_download_url). Tests never reach the real Cloudinary
// service — every "upload" just records metadata and returns a
// deterministic fake public_id/secure_url.
export const cloudinaryMockState = {
  uploadedAssets: new Map(),
  // Toggle to make the next upload_stream call fail, for rollback tests.
  failNextUpload: false,
  // Toggle to make the next destroy call report failure, for
  // pending_deletion tests.
  failNextDestroy: false,
};

export const resetCloudinaryMock = () => {
  cloudinaryMockState.uploadedAssets.clear();
  cloudinaryMockState.failNextUpload = false;
  cloudinaryMockState.failNextDestroy = false;
};

let counter = 0;

const buildUploadStream = (options, callback) => {
  const chunks = [];
  return {
    end(buffer) {
      chunks.push(buffer);
      if (cloudinaryMockState.failNextUpload) {
        cloudinaryMockState.failNextUpload = false;
        return callback(new Error('Simulated Cloudinary upload failure'));
      }

      counter += 1;
      const publicId = options.public_id || `mock-${counter}`;
      const bytes = Buffer.concat(chunks).length;
      const result = {
        public_id: publicId,
        asset_id: `asset-${counter}`,
        resource_type: options.resource_type || 'image',
        type: options.type || 'upload',
        format: 'jpg',
        bytes,
        width: 800,
        height: 600,
        folder: options.folder,
        secure_url: `https://res.cloudinary.com/test-cloud/${options.resource_type || 'image'}/${options.type || 'upload'}/${publicId}.jpg`,
      };
      cloudinaryMockState.uploadedAssets.set(publicId, result);
      callback(null, result);
    },
  };
};

vi.mock('cloudinary', () => {
  const v2 = {
    config: vi.fn(),
    uploader: {
      upload_stream: vi.fn((options, callback) => buildUploadStream(options, callback)),
      destroy: vi.fn(async (publicId) => {
        if (cloudinaryMockState.failNextDestroy) {
          cloudinaryMockState.failNextDestroy = false;
          throw new Error('Simulated Cloudinary destroy failure');
        }
        const existed = cloudinaryMockState.uploadedAssets.delete(publicId);
        return { result: existed ? 'ok' : 'not found' };
      }),
    },
    utils: {
      private_download_url: vi.fn(
        (publicId, format, options) =>
          `https://res.cloudinary.com/test-cloud/download?public_id=${publicId}&type=${options.type}&expires_at=${options.expires_at}`
      ),
    },
  };
  return { v2 };
});
