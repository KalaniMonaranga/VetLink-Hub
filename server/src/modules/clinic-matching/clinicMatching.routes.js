import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { validateNearbySearchQuery } from '../clinics/clinic.validator.js';
import { preview } from './clinicMatching.controller.js';

const router = Router();

router.get('/preview', authMiddleware, validateNearbySearchQuery, preview);

export default router;
