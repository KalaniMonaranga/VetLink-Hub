import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import {
  createForPet,
  listForPet,
  getById,
  createEmergencyRequestFromAssessment,
} from './triageAssessment.controller.js';
import {
  validateOwnerTriageAssessInput,
  validateTriageAssessmentIdParam,
  validateCreateEmergencyRequestFromAssessmentInput,
} from './triageAssessment.validator.js';
import { triageAssessmentRateLimiter, emergencyRequestRateLimiter } from '../../middleware/rateLimitMiddleware.js';

export const petTriageAssessmentRouter = Router({ mergeParams: true });

petTriageAssessmentRouter.post(
  '/',
  authMiddleware,
  authorizeRoles(ROLES.OWNER),
  triageAssessmentRateLimiter,
  validateOwnerTriageAssessInput,
  createForPet
);

petTriageAssessmentRouter.get('/', authMiddleware, authorizeRoles(ROLES.OWNER), listForPet);

export const triageAssessmentRouter = Router();

triageAssessmentRouter.get('/:triageAssessmentId', authMiddleware, validateTriageAssessmentIdParam, getById);

triageAssessmentRouter.post(
  '/:triageAssessmentId/create-emergency-request',
  authMiddleware,
  authorizeRoles(ROLES.OWNER),
  emergencyRequestRateLimiter,
  validateTriageAssessmentIdParam,
  validateCreateEmergencyRequestFromAssessmentInput,
  createEmergencyRequestFromAssessment
);

export default triageAssessmentRouter;
