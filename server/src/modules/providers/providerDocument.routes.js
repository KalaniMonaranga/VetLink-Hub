import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import { uploadSingleDocument } from '../../middleware/uploadMiddleware.js';
import {
  listMyDocuments,
  uploadMyDocument,
  removeMyDocument,
  getMyDocumentAccessUrl,
} from './providerDocument.controller.js';

const router = Router();

router.use(authMiddleware, authorizeRoles(ROLES.SERVICE_PROVIDER));

router.get('/', listMyDocuments);
router.post('/', uploadSingleDocument('document'), uploadMyDocument);
router.delete('/:mediaAssetId', removeMyDocument);
router.get('/:mediaAssetId/access-url', getMyDocumentAccessUrl);

export default router;
