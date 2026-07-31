import { writeAuditLog } from './writeAuditLog.js';

export const buildRequestContext = (req) => ({
  requestId: req.requestId,
  method: req.method,
  route: req.originalUrl,
  ipAddress: req.ip,
  userAgent: req.headers['user-agent'],
});

export const logRuleAudit = (req, rule, { action, entityType, idField, description }) =>
  writeAuditLog({
    actor: req.user.id,
    action,
    entityType,
    entityId: rule[idField],
    entityMongoId: rule._id,
    description,
    requestContext: buildRequestContext(req),
    result: 'success',
    metadata: { version: rule.version, isActive: rule.isActive },
  });
