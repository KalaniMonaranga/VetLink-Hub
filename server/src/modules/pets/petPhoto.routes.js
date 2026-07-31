import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import { uploadSingleImage } from '../../middleware/uploadMiddleware.js';
import { validatePetIdParam } from './pet.validator.js';
import { uploadPhoto, removePhoto } from './petPhoto.controller.js';

const router = Router({ mergeParams: true });

router.use(authMiddleware, authorizeRoles(ROLES.OWNER));

router.post('/', validatePetIdParam, uploadSingleImage('photo'), uploadPhoto);
router.delete('/', validatePetIdParam, removePhoto);

export default router;
