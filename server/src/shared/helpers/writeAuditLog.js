import { sanitizeAuditMetadata } from './sanitizeAuditMetadata.js';
import { AUDIT_RESULT } from '../constants/auditActions.js';

const computeChangedFields = (before, after) => {
  if (!before || !after || typeof before !== 'object' || typeof after !== 'object') {
    return [];
  }

  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  const changed = [];

  for (const key of keys) {
    const beforeValue = JSON.stringify(before[key] ?? null);
    const afterValue = JSON.stringify(after[key] ?? null);
    if (beforeValue !== afterValue) {
      changed.push(key);
    }
  }

  return changed;
};

export const writeAuditLog = async ({
  actor,
  action,
  entityType,
  entityId,
  entityMongoId,
  description,
  before,
  after,
  requestContext,
  result = AUDIT_RESULT.SUCCESS,
  statusCode,
  failureReason,
  metadata,
  session,
}) => {
  try {
    const { AuditLog } = await import('../../modules/audit-logs/auditLog.model.js');
    const { User } = await import('../../modules/users/user.model.js');

    let actorSnapshot;

    if (actor) {
      const actorUser = typeof actor === 'object' && actor.role ? actor : await User.findById(actor);
      if (actorUser) {
        actorSnapshot = {
          userId: actorUser.userId,
          firstName: actorUser.firstName,
          lastName: actorUser.lastName,
          email: actorUser.email,
          role: actorUser.role,
        };
      }
    }

    const safeBefore = sanitizeAuditMetadata(before ?? null);
    const safeAfter = sanitizeAuditMetadata(after ?? null);

    const doc = {
      actor: actor && typeof actor === 'object' ? actor._id : actor || undefined,
      actorSnapshot,
      action,
      entityType,
      entityId,
      entityMongoId,
      description,
      changes: {
        before: safeBefore,
        after: safeAfter,
        changedFields: computeChangedFields(safeBefore, safeAfter),
      },
      requestContext: sanitizeAuditMetadata(requestContext ?? {}),
      result,
      statusCode,
      failureReason,
      metadata: sanitizeAuditMetadata(metadata ?? {}),
    };

    if (session) {
      const [created] = await AuditLog.create([doc], { session });
      return created;
    }

    return await AuditLog.create(doc);
  } catch (error) {
    console.error('Audit log write failed:', error.message);
    return null;
  }
};
