import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { clinicImageAuthorizationMiddleware } from '../../middleware/clinicImageAuthorizationMiddleware.js';
import { uploadSingleImage } from '../../middleware/uploadMiddleware.js';
import { listImages, uploadImage, removeImage, setPrimary } from './clinicImage.controller.js';

const router = Router({ mergeParams: true });

// Listing is public (per spec: public users may view active clinic
// images), so only the mutating routes require authMiddleware +
// clinicImageAuthorizationMiddleware (admin or active clinic staff).
router.get('/', listImages);

router.post('/', authMiddleware, clinicImageAuthorizationMiddleware, uploadSingleImage('image'), uploadImage);
router.delete('/:mediaAssetId', authMiddleware, clinicImageAuthorizationMiddleware, removeImage);
router.patch('/:mediaAssetId/primary', authMiddleware, clinicImageAuthorizationMiddleware, setPrimary);

export default router;
