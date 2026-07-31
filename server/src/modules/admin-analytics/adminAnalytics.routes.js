import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import {
  summary,
  userGrowth,
  appointments,
  emergencies,
  medical,
  marketplace,
  verifications,
  recentActivity,
  trends,
} from './adminAnalytics.controller.js';
import { validateDateRangeQuery, validateRecentActivityQuery } from './adminAnalytics.validator.js';

const router = Router();

router.use(authMiddleware, authorizeRoles(ROLES.ADMIN));

router.get('/summary', summary);
router.get('/user-growth', validateDateRangeQuery, userGrowth);
router.get('/appointments', validateDateRangeQuery, appointments);
router.get('/emergencies', validateDateRangeQuery, emergencies);
router.get('/medical', validateDateRangeQuery, medical);
router.get('/marketplace', marketplace);
router.get('/verifications', verifications);
router.get('/recent-activity', validateRecentActivityQuery, recentActivity);
router.get('/trends', validateDateRangeQuery, trends);

export default router;
