import crypto from 'node:crypto';
import { env } from '../../config/environment.js';

const ENTITY_SEGMENT = Object.freeze({
  pet: 'pets',
  veterinarian: 'veterinarians',
  service_provider: 'providers',
  clinic: 'clinics',
  adoption_listing: 'adoptions',
});

// Folder paths are always built here from a fixed template plus the
// server-known businessId of the entity — never from client input — so
// there is no way for a request to traverse into another entity's folder
// or an arbitrary path.
export const buildMediaFolder = (entityType, entityBusinessId, { subfolder } = {}) => {
  const segment = ENTITY_SEGMENT[entityType];
  if (!segment) {
    throw new Error(`Unknown media entity type: ${entityType}`);
  }
  const parts = ['vetlink-hub', env.nodeEnv, segment, entityBusinessId];
  if (subfolder) {
    parts.push(subfolder);
  }
  return parts.join('/');
};

// Cloudinary public IDs are generated server-side from a random token, not
// from the original filename — this both prevents any path-traversal via a
// crafted filename and avoids leaking the original filename into a public
// asset path.
export const generateMediaPublicId = (prefix) => {
  const random = crypto.randomBytes(12).toString('hex');
  return `${prefix}-${Date.now()}-${random}`;
};
