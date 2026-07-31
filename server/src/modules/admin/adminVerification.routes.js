import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import {
  getPendingVeterinarians,
  getVeterinarianProfile,
  approveVeterinarianHandler,
  rejectVeterinarianHandler,
  suspendVeterinarianHandler,
  listVeterinarianDocuments,
  getVeterinarianDocumentAccessUrl,
  getPendingProviders,
  getProviderProfile,
  approveProviderHandler,
  rejectProviderHandler,
  suspendProviderHandler,
  listProviderDocuments,
  getProviderDocumentAccessUrl,
} from './adminVerification.controller.js';

const router = Router();

router.use(authMiddleware, authorizeRoles(ROLES.ADMIN));

router.get('/veterinarians/pending', getPendingVeterinarians);
router.get('/veterinarians/:veterinarianId', getVeterinarianProfile);
router.get('/veterinarians/:veterinarianId/documents', listVeterinarianDocuments);
router.get('/veterinarians/:veterinarianId/documents/:mediaAssetId/access-url', getVeterinarianDocumentAccessUrl);
router.patch('/veterinarians/:veterinarianId/approve', approveVeterinarianHandler);
router.patch('/veterinarians/:veterinarianId/reject', rejectVeterinarianHandler);
router.patch('/veterinarians/:veterinarianId/suspend', suspendVeterinarianHandler);

router.get('/providers/pending', getPendingProviders);
router.get('/providers/:providerId', getProviderProfile);
router.get('/providers/:providerId/documents', listProviderDocuments);
router.get('/providers/:providerId/documents/:mediaAssetId/access-url', getProviderDocumentAccessUrl);
router.patch('/providers/:providerId/approve', approveProviderHandler);
router.patch('/providers/:providerId/reject', rejectProviderHandler);
router.patch('/providers/:providerId/suspend', suspendProviderHandler);

export default router;
