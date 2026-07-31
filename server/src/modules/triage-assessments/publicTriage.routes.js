import { Router } from 'express';
import { publicAssess } from './triageAssessment.controller.js';
import { validatePublicTriageAssessInput } from './triageAssessment.validator.js';
import { triagePublicRateLimiter } from '../../middleware/rateLimitMiddleware.js';

const router = Router();

router.post('/assess', triagePublicRateLimiter, validatePublicTriageAssessInput, publicAssess);

export default router;
