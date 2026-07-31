import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { approvedVeterinarianMiddleware } from '../../middleware/approvedVeterinarianMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import { listForPet, getById, acknowledge } from './conflictAlert.controller.js';

export const petConflictAlertRouter = Router({ mergeParams: true });

petConflictAlertRouter.get('/', authMiddleware, listForPet);

export const conflictAlertRouter = Router();

conflictAlertRouter.get('/:conflictAlertId', authMiddleware, getById);

conflictAlertRouter.patch(
  '/:conflictAlertId/acknowledge',
  authMiddleware,
  authorizeRoles(ROLES.VETERINARIAN),
  approvedVeterinarianMiddleware,
  acknowledge
);

export default conflictAlertRouter;
