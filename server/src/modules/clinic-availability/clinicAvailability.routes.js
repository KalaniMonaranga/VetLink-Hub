import { Router } from 'express';
import { getAvailability } from './clinicAvailability.controller.js';

const router = Router({ mergeParams: true });

router.get('/', getAvailability);

export default router;
