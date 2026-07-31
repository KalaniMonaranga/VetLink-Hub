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
  remove,
  sign,
  createAmendmentHandler,
  listAmendments,
} from './medicalRecord.controller.js';
import {
  validateMedicalRecordCreateInput,
  validateMedicalRecordUpdateInput,
  validateAmendmentCreateInput,
  validateRecordIdParam,
} from './medicalRecord.validator.js';

const router = Router();

const veterinarianWriteAccess = [
  authMiddleware,
  authorizeRoles(ROLES.VETERINARIAN),
  approvedVeterinarianMiddleware,
];

router.post(
  '/pets/:petId',
  ...veterinarianWriteAccess,
  validateMedicalRecordCreateInput,
  create
);

router.get('/pets/:petId', authMiddleware, listForPet);

router.get('/:recordId', authMiddleware, validateRecordIdParam, getById);

router.patch(
  '/:recordId',
  ...veterinarianWriteAccess,
  validateRecordIdParam,
  validateMedicalRecordUpdateInput,
  update
);

router.delete('/:recordId', ...veterinarianWriteAccess, validateRecordIdParam, remove);

router.post('/:recordId/sign', ...veterinarianWriteAccess, validateRecordIdParam, sign);

router.post(
  '/:recordId/amendments',
  ...veterinarianWriteAccess,
  validateRecordIdParam,
  validateAmendmentCreateInput,
  createAmendmentHandler
);

router.get('/:recordId/amendments', authMiddleware, validateRecordIdParam, listAmendments);

export default router;
