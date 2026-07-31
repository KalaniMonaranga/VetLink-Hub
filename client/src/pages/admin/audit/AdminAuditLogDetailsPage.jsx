import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminAuditLogService } from '../../../services/adminAuditLogService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { AdminDetailSection } from '../../../components/admin/AdminDetailSection';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access audit logs.',
    404: 'This audit log entry was not found.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load this audit log entry right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

function formatDateTime(value) {
  if (!value) return 'Not set';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Not set';
  return parsed.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

// Renders sanitized metadata as formatted, escaped text (JSON.stringify +
// a <pre> element) — never via dangerouslySetInnerHTML — so any accidental
// HTML/script content in stored metadata is displayed as inert text.
function MetadataBlock({ label, value }) {
  if (!value || (typeof value === 'object' && Object.keys(value).length === 0)) return null;
  return (
    <div className="admin-metadata-block">
      <h4>{label}</h4>
      <pre className="admin-metadata-block__content">{JSON.stringify(value, null, 2)}</pre>
    </div>
  );
}

export function AdminAuditLogDetailsPage() {
  const { auditLogId } = useParams();

  const [auditLog, setAuditLog] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadAuditLog = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminAuditLogService.getAuditLog(auditLogId);
      setAuditLog(result);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAuditLog();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auditLogId]);

  if (isLoading) {
    return <AppLoader label="Loading audit log entry..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadAuditLog}
      />
    );
  }

  return (
    <div className="admin-page">
      <Link to="/admin/audit-logs" className="pet-form__back-link">
        Back to Audit Logs
      </Link>

      <header className="admin-page-header">
        <div>
          <h2>{auditLog.description}</h2>
          <p className="admin-page__id">{auditLog.auditLogId}</p>
        </div>
      </header>

      <AdminDetailSection
        title="Action Details"
        fields={[
          { label: 'Action', value: auditLog.action },
          { label: 'Entity Type', value: auditLog.entityType },
          { label: 'Entity ID', value: auditLog.entityId },
          { label: 'Result', value: auditLog.result },
          {
            label: 'Actor',
            value: auditLog.actorSnapshot
              ? `${auditLog.actorSnapshot.firstName} ${auditLog.actorSnapshot.lastName} (${auditLog.actorSnapshot.role})`
              : 'System',
          },
          { label: 'Request ID', value: auditLog.requestContext?.requestId },
          { label: 'Time', value: formatDateTime(auditLog.createdAt) },
        ]}
      />

      {auditLog.failureReason && (
        <AdminDetailSection
          title="Failure Reason"
          fields={[{ label: 'Reason', value: auditLog.failureReason }]}
        />
      )}

      <AdminDetailSection title="Metadata">
        <MetadataBlock label="Metadata" value={auditLog.metadata} />
        <MetadataBlock label="Changed Fields" value={auditLog.changes?.changedFields} />
        {!auditLog.metadata && !auditLog.changes?.changedFields?.length && (
          <p className="pet-form__notice">No additional metadata recorded for this action.</p>
        )}
      </AdminDetailSection>
    </div>
  );
}
