import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { getRoadmap, regenerateRoadmap } from './healthRoadmap.controller.js';

const router = Router({ mergeParams: true });

router.use(authMiddleware);

router.get('/', getRoadmap);
router.post('/regenerate', regenerateRoadmap);

export default router;
