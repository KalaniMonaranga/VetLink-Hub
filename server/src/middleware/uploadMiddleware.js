import multer from 'multer';
import { ApiError } from '../core/ApiError.js';
import { PUBLIC_IMAGE_MAX_BYTES, VERIFICATION_DOCUMENT_MAX_BYTES } from '../shared/constants/mediaAssetConstants.js';

// Multer throws a MulterError (not an ApiError) for file-size/count/field
// problems — normalize it to our 400 response shape here so callers of
// uploadSingleImage/uploadSingleDocument never need to special-case it.
const wrapMulterMiddleware = (multerMiddleware) => (req, res, next) => {
  multerMiddleware(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      return next(ApiError.badRequest(`Upload rejected: ${err.message}`));
    }
    return next(err);
  });
};

// Memory storage only — uploads are never written to permanent local disk.
// Real content validation (magic bytes) happens afterward in
// fileValidation.js; Multer's fileFilter here is just a fast, cheap
// first-pass rejection on the browser-declared MIME type.
const storage = multer.memoryStorage();

const imageFileFilter = (req, file, cb) => {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
    return cb(null, false);
  }
  cb(null, true);
};

const documentFileFilter = (req, file, cb) => {
  if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.mimetype)) {
    return cb(null, false);
  }
  cb(null, true);
};

export const uploadSingleImage = (fieldName) =>
  wrapMulterMiddleware(
    multer({
      storage,
      limits: { fileSize: PUBLIC_IMAGE_MAX_BYTES, files: 1 },
      fileFilter: imageFileFilter,
    }).single(fieldName)
  );

export const uploadSingleDocument = (fieldName) =>
  wrapMulterMiddleware(
    multer({
      storage,
      limits: { fileSize: VERIFICATION_DOCUMENT_MAX_BYTES, files: 1 },
      fileFilter: documentFileFilter,
    }).single(fieldName)
  );
