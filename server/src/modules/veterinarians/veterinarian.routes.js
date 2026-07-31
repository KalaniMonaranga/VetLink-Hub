import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import {
  getMyVeterinarianProfile,
  updateMyVeterinarianProfile,
  submitMyVeterinarianProfile,
} from './veterinarian.controller.js';
import { validateVeterinarianUpdateInput } from './veterinarian.validator.js';

const router = Router();

router.use(authMiddleware, authorizeRoles(ROLES.VETERINARIAN));

router.get('/me', getMyVeterinarianProfile);
router.patch('/me', validateVeterinarianUpdateInput, updateMyVeterinarianProfile);
router.post('/me/submit', submitMyVeterinarianProfile);

export default router;
