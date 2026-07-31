import { Router } from 'express';
import { authMiddleware } from '../../middleware/authMiddleware.js';
import { authorizeRoles } from '../../middleware/roleMiddleware.js';
import { ROLES } from '../../shared/constants/roles.js';
import { list, getById, listForEntity, listForActor } from './auditLog.controller.js';
import {
  validateAuditLogQuery,
  validateAuditLogIdParam,
  validateEntityTypeParam,
  validateUserIdParam,
} from './auditLog.validator.js';

const router = Router();

router.use(authMiddleware, authorizeRoles(ROLES.ADMIN));

router.get('/', validateAuditLogQuery, list);
router.get('/entity/:entityType/:entityId', validateEntityTypeParam, validateAuditLogQuery, listForEntity);
router.get('/actor/:userId', validateUserIdParam, validateAuditLogQuery, listForActor);
router.get('/:auditLogId', validateAuditLogIdParam, getById);

export default router;
