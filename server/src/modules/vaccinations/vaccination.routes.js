import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { approvedVeterinarianMiddleware } from '../../middleware/approvedVeterinarianMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import {
  addOwnerReported,
  recordByVeterinarian,
  listForPet,
  listUpcomingForPet,
  update,
  verify,
} from './vaccination.controller.js';
import {
  validateVaccinationCreateInput,
  validateVaccinationUpdateInput,
  validateVaccinationIdParam,
} from './vaccination.validator.js';

const veterinarianWriteAccess = [
  authMiddleware,
  authorizeRoles(ROLES.VETERINARIAN),
  approvedVeterinarianMiddleware,
];

export const petVaccinationRouter = Router({ mergeParams: true });

petVaccinationRouter.post(
  '/owner-reported',
  authMiddleware,
  authorizeRoles(ROLES.OWNER),
  validateVaccinationCreateInput,
  addOwnerReported
);

petVaccinationRouter.get('/upcoming', authMiddleware, authorizeRoles(ROLES.OWNER), listUpcomingForPet);

petVaccinationRouter.post(
  '/',
  ...veterinarianWriteAccess,
  validateVaccinationCreateInput,
  recordByVeterinarian
);

petVaccinationRouter.get('/', authMiddleware, listForPet);

export const vaccinationRouter = Router();

vaccinationRouter.patch(
  '/:vaccinationId',
  ...veterinarianWriteAccess,
  validateVaccinationIdParam,
  validateVaccinationUpdateInput,
  update
);

vaccinationRouter.patch(
  '/:vaccinationId/verify',
  ...veterinarianWriteAccess,
  validateVaccinationIdParam,
  verify
);

export default vaccinationRouter;
