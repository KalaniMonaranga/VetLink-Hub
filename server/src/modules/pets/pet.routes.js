import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import {
  create,
  list,
  getById,
  update,
  remove,
  getPassport,
} from './pet.controller.js';
import {
  validatePetCreateInput,
  validatePetUpdateInput,
  validatePetIdParam,
} from './pet.validator.js';

const router = Router();

router.use(authMiddleware, authorizeRoles(ROLES.OWNER));

router.post('/', validatePetCreateInput, create);
router.get('/', list);
router.get('/:petId', validatePetIdParam, getById);
router.patch('/:petId', validatePetIdParam, validatePetUpdateInput, update);
router.delete('/:petId', validatePetIdParam, remove);
router.get('/:petId/passport', validatePetIdParam, getPassport);

export default router;
