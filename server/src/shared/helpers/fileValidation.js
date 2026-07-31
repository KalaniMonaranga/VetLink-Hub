import { fileTypeFromBuffer } from 'file-type';
import { ApiError } from '../../core/ApiError.js';
import { PUBLIC_IMAGE_MAX_BYTES, VERIFICATION_DOCUMENT_MAX_BYTES } from '../constants/mediaAssetConstants.js';

const ALLOWED_PUBLIC_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_DOCUMENT_MIME = new Set(['application/pdf', 'image/jpeg', 'image/png']);

// A conservative denylist check on the client-declared MIME type, checked
// before we even look at file bytes — catches the common "rename .html to
// .png" case with a clear message instead of a generic "unsupported" error.
const DANGEROUS_MIME_HINTS = [
  'svg',
  'html',
  'javascript',
  'zip',
  'x-msdownload',
  'x-executable',
  'x-sh',
  'octet-stream',
];

const sniffLooksDangerous = (declaredMime) => {
  const lower = (declaredMime || '').toLowerCase();
  return DANGEROUS_MIME_HINTS.some((hint) => lower.includes(hint));
};

/**
 * Validates an in-memory upload buffer against an allow-list of real file
 * types (detected from magic bytes, never trusting the extension or the
 * browser-supplied Content-Type alone) and a byte-size ceiling. Throws
 * ApiError.badRequest on any mismatch; callers never need to distinguish
 * validation failure reasons beyond the message text.
 */
export const validateUploadBuffer = async (file, { kind }) => {
  if (!file || !file.buffer || file.buffer.length === 0) {
    throw ApiError.badRequest('No file was uploaded');
  }

  const maxBytes = kind === 'document' ? VERIFICATION_DOCUMENT_MAX_BYTES : PUBLIC_IMAGE_MAX_BYTES;
  if (file.size > maxBytes || file.buffer.length > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    throw ApiError.badRequest(`File exceeds the maximum allowed size of ${maxMb}MB`);
  }

  if (sniffLooksDangerous(file.mimetype)) {
    throw ApiError.badRequest('This file type is not allowed');
  }

  const allowedMime = kind === 'document' ? ALLOWED_DOCUMENT_MIME : ALLOWED_PUBLIC_IMAGE_MIME;

  // PDFs are the one allowed type file-type's image/media sniffing handles
  // uniformly alongside JPEG/PNG — detectedType.mime will be
  // 'application/pdf' for a real PDF header, so no separate branch is
  // needed for documents vs. images here.
  const detectedType = await fileTypeFromBuffer(file.buffer);

  if (!detectedType || !allowedMime.has(detectedType.mime)) {
    throw ApiError.badRequest('The file content does not match an allowed file type');
  }

  if (!allowedMime.has(file.mimetype)) {
    throw ApiError.badRequest('The declared file type is not allowed');
  }

  if (file.mimetype !== detectedType.mime) {
    throw ApiError.badRequest('The file content does not match its declared type');
  }

  return { mime: detectedType.mime, ext: detectedType.ext };
};

export const sanitizeFilename = (originalFilename) => {
  const base = (originalFilename || 'file').split(/[/\\]/).pop();
  const withoutTraversal = base.replace(/\.\./g, '');
  const safe = withoutTraversal.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 150);
  return safe || 'file';
};
