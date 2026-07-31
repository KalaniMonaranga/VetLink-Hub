import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { approvedVeterinarianMiddleware } from '../../middleware/approvedVeterinarianMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import {
  create,
  listForPet,
  getById,
  update,
  recheck,
  sign,
  cancel,
  remove,
} from './prescription.controller.js';
import {
  validatePrescriptionCreateInput,
  validatePrescriptionUpdateInput,
  validatePrescriptionIdParam,
  validateCancelInput,
} from './prescription.validator.js';

const veterinarianWriteAccess = [
  authMiddleware,
  authorizeRoles(ROLES.VETERINARIAN),
  approvedVeterinarianMiddleware,
];

export const petPrescriptionRouter = Router({ mergeParams: true });

petPrescriptionRouter.post('/', ...veterinarianWriteAccess, validatePrescriptionCreateInput, create);
petPrescriptionRouter.get('/', authMiddleware, listForPet);

export const prescriptionRouter = Router();

prescriptionRouter.get('/:prescriptionId', authMiddleware, validatePrescriptionIdParam, getById);

prescriptionRouter.patch(
  '/:prescriptionId',
  ...veterinarianWriteAccess,
  validatePrescriptionIdParam,
  validatePrescriptionUpdateInput,
  update
);

prescriptionRouter.post(
  '/:prescriptionId/recheck-conflicts',
  ...veterinarianWriteAccess,
  validatePrescriptionIdParam,
  recheck
);

prescriptionRouter.post(
  '/:prescriptionId/sign',
  ...veterinarianWriteAccess,
  validatePrescriptionIdParam,
  sign
);

prescriptionRouter.post(
  '/:prescriptionId/cancel',
  ...veterinarianWriteAccess,
  validatePrescriptionIdParam,
  validateCancelInput,
  cancel
);

prescriptionRouter.delete(
  '/:prescriptionId',
  ...veterinarianWriteAccess,
  validatePrescriptionIdParam,
  remove
);

export default prescriptionRouter;
