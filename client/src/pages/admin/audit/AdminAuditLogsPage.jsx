import { useEffect, useState } from 'react';
import { adminAuditLogService } from '../../../services/adminAuditLogService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { EmptyState } from '../../../components/common/EmptyState';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader';
import { AdminFilterBar } from '../../../components/admin/AdminFilterBar';
import { AdminStatusFilter } from '../../../components/admin/AdminStatusFilter';
import { AdminDataTable } from '../../../components/admin/AdminDataTable';
import { AdminPagination } from '../../../components/admin/AdminPagination';
import { AdminDateRangeFilter } from '../../../components/admin/AdminDateRangeFilter';

const ACTION_OPTIONS = [
  'create', 'update', 'approve', 'reject', 'suspend', 'reactivate', 'publish', 'pause', 'deactivate',
  'verify', 'sign', 'amend', 'cancel', 'complete', 'mark_no_show', 'accept', 'start', 'hide', 'unhide',
  'flag', 'assign', 'reschedule', 'export_report', 'generate_report', 'login_success', 'login_failure',
  'logout', 'password_change', 'account_status_change',
].map((a) => ({ value: a, label: a.replace(/_/g, ' ') }));

const ENTITY_TYPE_OPTIONS = [
  'user', 'owner', 'pet', 'veterinarian', 'provider', 'clinic', 'clinic_staff', 'appointment',
  'emergency_request', 'medical_record', 'medical_amendment', 'vaccination', 'prescription',
  'conflict_alert', 'service_listing', 'service_booking', 'adoption_listing', 'adoption_application',
  'review', 'rule', 'report', 'notification', 'system',
].map((e) => ({ value: e, label: e.replace(/_/g, ' ') }));

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Please review the filters.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access audit logs.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load audit logs right now. Please try again later.' };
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

export function AdminAuditLogsPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState('');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [page, setPage] = useState(1);

  const buildParams = (targetPage) => ({
    page: targetPage,
    limit: 25,
    search: search || undefined,
    action: action || undefined,
    entityType: entityType || undefined,
    startDate: dateRange.startDate || undefined,
    endDate: dateRange.endDate || undefined,
  });

  const loadLogs = async (params) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminAuditLogService.listAuditLogs(params);
      setItems(Array.isArray(result.items) ? result.items : []);
      setPagination(result.pagination);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLogs({ page: 1, limit: 25 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyFilters = () => {
    setPage(1);
    loadLogs(buildParams(1));
  };

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    loadLogs(buildParams(nextPage));
  };

  return (
    <div className="admin-page">
      <AdminPageHeader title="Audit Logs" description="Review administrative and system actions." />

      <AdminFilterBar onSubmit={applyFilters}>
        <div className="form-field">
          <label htmlFor="audit-search">Search</label>
          <input
            id="audit-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Description text"
          />
        </div>
        <AdminStatusFilter id="audit-action" label="Action" value={action} onChange={setAction} options={ACTION_OPTIONS} />
        <AdminStatusFilter
          id="audit-entity-type"
          label="Entity type"
          value={entityType}
          onChange={setEntityType}
          options={ENTITY_TYPE_OPTIONS}
        />
        <AdminDateRangeFilter
          startDate={dateRange.startDate}
          endDate={dateRange.endDate}
          onChange={setDateRange}
          onApply={applyFilters}
        />
        <button type="submit" className="btn btn--primary">
          Apply Filters
        </button>
      </AdminFilterBar>

      {isLoading && <AppLoader label="Loading audit logs..." />}

      {!isLoading && loadError && (
        <ErrorMessage
          message={loadError.message}
          details={loadError.details}
          requestId={loadError.requestId}
          onRetry={() => loadLogs(buildParams(page))}
        />
      )}

      {!isLoading && !loadError && items.length === 0 && (
        <EmptyState title="No audit log entries found" message="Try adjusting your search or filters." />
      )}

      {!isLoading && !loadError && items.length > 0 && (
        <>
          <AdminDataTable
            caption="Audit log entries"
            columns={[
              { key: 'auditLogId', label: 'Audit ID' },
              { key: 'action', label: 'Action' },
              { key: 'entityType', label: 'Entity Type' },
              { key: 'entityId', label: 'Entity ID' },
              {
                key: 'actor',
                label: 'Actor',
                render: (row) =>
                  row.actorSnapshot ? `${row.actorSnapshot.firstName} ${row.actorSnapshot.lastName}` : 'System',
              },
              { key: 'createdAt', label: 'Time', render: (row) => formatDateTime(row.createdAt) },
            ]}
            rows={items.map((l) => ({ id: l.auditLogId, ...l }))}
            getRowLink={(row) => `/admin/audit-logs/${row.auditLogId}`}
          />
          <AdminPagination pagination={pagination} onPageChange={handlePageChange} />
        </>
      )}
    </div>
  );
}
