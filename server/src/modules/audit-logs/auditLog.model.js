import mongoose from 'mongoose';
import { generateBusinessId } from '../../shared/helpers/generateBusinessId.js';
import { AUDIT_ACTION_VALUES, AUDIT_RESULT, AUDIT_RESULT_VALUES } from '../../shared/constants/auditActions.js';
import { AUDIT_ENTITY_TYPE_VALUES } from '../../shared/constants/auditEntityTypes.js';

const auditLogSchema = new mongoose.Schema(
  {
    auditLogId: {
      type: String,
      unique: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    actorSnapshot: {
      userId: String,
      firstName: String,
      lastName: String,
      email: String,
      role: String,
    },

    action: {
      type: String,
      enum: AUDIT_ACTION_VALUES,
      required: [true, 'action is required'],
    },

    entityType: {
      type: String,
      enum: AUDIT_ENTITY_TYPE_VALUES,
      required: [true, 'entityType is required'],
    },
    entityId: { type: String },
    entityMongoId: { type: mongoose.Schema.Types.ObjectId },

    description: { type: String, trim: true },

    changes: {
      before: { type: mongoose.Schema.Types.Mixed },
      after: { type: mongoose.Schema.Types.Mixed },
      changedFields: { type: [String], default: [] },
    },

    requestContext: {
      requestId: String,
      method: String,
      route: String,
      ipAddress: String,
      userAgent: String,
    },

    result: {
      type: String,
      enum: AUDIT_RESULT_VALUES,
      default: AUDIT_RESULT.SUCCESS,
    },
    statusCode: { type: Number },
    failureReason: { type: String, trim: true },

    metadata: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

auditLogSchema.pre('save', async function assignAuditLogId() {
  if (this.auditLogId) {
    return;
  }

  this.auditLogId = await generateBusinessId('auditLogId', 'AUD');
});

auditLogSchema.index({ actor: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1 });
auditLogSchema.index({ result: 1, createdAt: -1 });
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ 'requestContext.requestId': 1 });

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
