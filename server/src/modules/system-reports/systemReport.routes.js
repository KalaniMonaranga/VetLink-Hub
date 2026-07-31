import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { reportGenerationRateLimiter } from '../../middleware/rateLimitMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import { generate, list, getById, exportReport } from './systemReport.controller.js';
import {
  validateGenerateReportInput,
  validateReportListQuery,
  validateReportIdParam,
} from './systemReport.validator.js';

const router = Router();

router.use(authMiddleware, authorizeRoles(ROLES.ADMIN));

router.post('/generate', reportGenerationRateLimiter, validateGenerateReportInput, generate);
router.get('/', validateReportListQuery, list);
router.get('/:reportId', validateReportIdParam, getById);
router.get('/:reportId/export', validateReportIdParam, exportReport);

export default router;
