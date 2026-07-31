import { v2 as cloudinary } from 'cloudinary';
import { env } from './environment.js';
import { ApiError } from '../core/ApiError.js';
import { logger } from './logger.js';
import { MEDIA_RESOURCE_TYPE, MEDIA_DELIVERY_TYPE, SIGNED_ACCESS_URL_TTL_SECONDS } from '../shared/constants/mediaAssetConstants.js';

cloudinary.config({
  cloud_name: env.cloudinary.cloudName,
  api_key: env.cloudinary.apiKey,
  api_secret: env.cloudinary.apiSecret,
  secure: true,
});

export const isCloudinaryConfigured = () =>
  Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);

export const assertCloudinaryConfigured = () => {
  if (!isCloudinaryConfigured()) {
    throw ApiError.internal('Media uploads are not available right now');
  }
};

const UPLOAD_TIMEOUT_MS = 30_000;

const uploadFromBuffer = (buffer, options) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      resolve(result);
    });
    stream.end(buffer);
  });

// Never rethrows the raw Cloudinary SDK error object — only a safe message
// and, when present, its numeric http_code — so a controller can always
// convert this into an ApiError without risking leaking internal details
// (request signatures, account info) to a client response or log line.
const normalizeCloudinaryError = (error, context) => {
  logger.error('Cloudinary operation failed', {
    context,
    message: error?.message || 'Unknown Cloudinary error',
    httpCode: error?.http_code,
  });
  return ApiError.internal('The media service is temporarily unavailable. Please try again.');
};

/**
 * Uploads a public image (pet photo, clinic image, adoption listing image)
 * from an in-memory buffer. Public "upload" delivery — safe for permanent
 * public URLs. Applies orientation auto-correction, metadata stripping, and
 * a sane max-dimension cap so a client can never push a decompression-bomb
 * sized image into storage.
 */
export const uploadImageStream = async (buffer, { publicId, folder }) => {
  assertCloudinaryConfigured();
  try {
    const result = await uploadFromBuffer(buffer, {
      resource_type: MEDIA_RESOURCE_TYPE.IMAGE,
      type: MEDIA_DELIVERY_TYPE.UPLOAD,
      public_id: publicId,
      folder,
      overwrite: false,
      unique_filename: false,
      use_filename: false,
      timeout: UPLOAD_TIMEOUT_MS,
      transformation: [{ width: 4000, height: 4000, crop: 'limit' }, { angle: 'auto' }],
      metadata: false,
    });
    return normalizeUploadResult(result);
  } catch (error) {
    throw normalizeCloudinaryError(error, 'uploadImageStream');
  }
};

/**
 * Uploads a sensitive verification document (PDF/JPEG/PNG) using
 * authenticated private delivery — Cloudinary will not serve this asset via
 * a plain public URL under any circumstances; every access requires a
 * signed URL minted by generateAuthenticatedAssetUrl.
 */
export const uploadAuthenticatedDocumentStream = async (buffer, { publicId, folder, resourceType }) => {
  assertCloudinaryConfigured();
  try {
    const result = await uploadFromBuffer(buffer, {
      resource_type: resourceType || MEDIA_RESOURCE_TYPE.IMAGE,
      type: MEDIA_DELIVERY_TYPE.AUTHENTICATED,
      public_id: publicId,
      folder,
      overwrite: false,
      unique_filename: false,
      use_filename: false,
      timeout: UPLOAD_TIMEOUT_MS,
      metadata: false,
    });
    return normalizeUploadResult(result, { omitSecureUrl: true });
  } catch (error) {
    throw normalizeCloudinaryError(error, 'uploadAuthenticatedDocumentStream');
  }
};

function normalizeUploadResult(result, { omitSecureUrl = false } = {}) {
  return {
    publicId: result.public_id,
    assetId: result.asset_id,
    resourceType: result.resource_type,
    deliveryType: result.type,
    format: result.format,
    bytes: result.bytes,
    width: result.width,
    height: result.height,
    folder: result.folder,
    secureUrl: omitSecureUrl ? undefined : result.secure_url,
  };
}

/**
 * Best-effort deletion. Returns { attempted: true, succeeded } rather than
 * throwing — callers decide how to record a failure (e.g. mark a
 * MediaAsset pending_deletion) since a failed Cloudinary-side cleanup must
 * never fail the user-facing request that triggered it.
 */
export const deleteCloudinaryAsset = async (publicId, { resourceType, deliveryType }) => {
  if (!isCloudinaryConfigured()) {
    return { attempted: false, succeeded: false };
  }
  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType || MEDIA_RESOURCE_TYPE.IMAGE,
      type: deliveryType || MEDIA_DELIVERY_TYPE.UPLOAD,
      invalidate: true,
      timeout: UPLOAD_TIMEOUT_MS,
    });
    return { attempted: true, succeeded: result?.result === 'ok' || result?.result === 'not found' };
  } catch (error) {
    logger.error('Cloudinary deletion failed', { publicId, message: error?.message });
    return { attempted: true, succeeded: false };
  }
};

/**
 * Generates a short-lived signed URL for an authenticated/private asset.
 * The signature is time-bound (default 5 minutes) and computed server-side
 * only — the client never receives anything it could use to mint its own
 * signature or extend the expiry.
 */
export const generateAuthenticatedAssetUrl = (
  publicId,
  { resourceType = MEDIA_RESOURCE_TYPE.IMAGE, format, forceDownload = false } = {}
) => {
  assertCloudinaryConfigured();
  const expiresAt = Math.floor(Date.now() / 1000) + SIGNED_ACCESS_URL_TTL_SECONDS;

  const url = cloudinary.utils.private_download_url(publicId, format, {
    resource_type: resourceType,
    type: MEDIA_DELIVERY_TYPE.AUTHENTICATED,
    expires_at: expiresAt,
    attachment: forceDownload,
  });

  return { url, expiresAt };
};

export default cloudinary;
