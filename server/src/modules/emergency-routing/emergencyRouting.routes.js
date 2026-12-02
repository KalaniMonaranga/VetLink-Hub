import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { validateEmergencyRouteEstimateInput } from './emergencyRouting.validator.js';
import { estimate } from './emergencyRouting.controller.js';

const router = Router();

router.post('/estimate', authMiddleware, validateEmergencyRouteEstimateInput, estimate);

export default router;
