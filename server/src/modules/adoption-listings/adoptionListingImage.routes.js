import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { approvedProviderMiddleware } from '../../middleware/approvedProviderMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import { uploadSingleImage } from '../../middleware/uploadMiddleware.js';
import { listImages, uploadImage, removeImage, reorderImages, listPublicImages } from './adoptionListingImage.controller.js';

export const providerAdoptionListingImageRouter = Router({ mergeParams: true });

providerAdoptionListingImageRouter.use(
  authMiddleware,
  authorizeRoles(ROLES.SERVICE_PROVIDER),
  approvedProviderMiddleware
);

providerAdoptionListingImageRouter.get('/', listImages);
providerAdoptionListingImageRouter.post('/', uploadSingleImage('image'), uploadImage);
providerAdoptionListingImageRouter.delete('/:mediaAssetId', removeImage);
providerAdoptionListingImageRouter.patch('/reorder', reorderImages);

export const publicAdoptionListingImageRouter = Router({ mergeParams: true });
publicAdoptionListingImageRouter.get('/', listPublicImages);

export default providerAdoptionListingImageRouter;
