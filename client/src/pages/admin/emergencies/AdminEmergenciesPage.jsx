import { useCallback, useEffect, useState } from 'react';
import { adminEmergencyService } from '../../../services/adminEmergencyService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { EmptyState } from '../../../components/common/EmptyState';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader';
import { AdminFilterBar } from '../../../components/admin/AdminFilterBar';
import { AdminStatusFilter } from '../../../components/admin/AdminStatusFilter';
import { AdminDataTable } from '../../../components/admin/AdminDataTable';
import { AdminPagination } from '../../../components/admin/AdminPagination';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { useEmergencyRealtime } from '../../../hooks/useEmergencyRealtime';

const STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'matching', label: 'Matching' },
  { value: 'matched', label: 'Matched' },
  { value: 'clinic_selected', label: 'Clinic selected' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'en_route', label: 'En route' },
  { value: 'arrived', label: 'Arrived' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const URGENCY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Please review the filters.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access emergency monitoring.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load emergency requests right now. Please try again later.' };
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

export function AdminEmergenciesPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [triageRiskLevel, setTriageRiskLevel] = useState('');
  const [page, setPage] = useState(1);

  const buildParams = (targetPage) => ({
    page: targetPage,
    limit: 25,
    search: search || undefined,
    status: status || undefined,
    triageRiskLevel: triageRiskLevel || undefined,
  });

  const loadEmergencies = async (params) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminEmergencyService.listEmergencies(params);
      setItems(Array.isArray(result.items) ? result.items : []);
      setPagination(result.pagination);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadEmergencies({ page: 1, limit: 25 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEmergencyRealtime(
    useCallback(() => {
      loadEmergencies(buildParams(page));
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, search, status, triageRiskLevel])
  );

  const applyFilters = () => {
    setPage(1);
    loadEmergencies(buildParams(1));
  };

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    loadEmergencies(buildParams(nextPage));
  };

  return (
    <div className="admin-page">
      <AdminPageHeader title="Emergencies" description="Monitor emergency requests across the platform." />

      <AdminFilterBar onSubmit={applyFilters}>
        <div className="form-field">
          <label htmlFor="emergency-search">Search</label>
          <input
            id="emergency-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Emergency request ID"
          />
        </div>
        <AdminStatusFilter id="emergency-status" label="Status" value={status} onChange={setStatus} options={STATUS_OPTIONS} />
        <AdminStatusFilter
          id="emergency-urgency"
          label="Owner-reported urgency"
          value={triageRiskLevel}
          onChange={setTriageRiskLevel}
          options={URGENCY_OPTIONS}
        />
        <button type="submit" className="btn btn--primary">
          Apply Filters
        </button>
      </AdminFilterBar>

      {isLoading && <AppLoader label="Loading emergency requests..." />}

      {!isLoading && loadError && (
        <ErrorMessage
          message={loadError.message}
          details={loadError.details}
          requestId={loadError.requestId}
          onRetry={() => loadEmergencies(buildParams(page))}
        />
      )}

      {!isLoading && !loadError && items.length === 0 && (
        <EmptyState title="No emergency requests found" message="Try adjusting your search or filters." />
      )}

      {!isLoading && !loadError && items.length > 0 && (
        <>
          <AdminDataTable
            caption="Emergency requests"
            columns={[
              { key: 'emergencyRequestId', label: 'Emergency ID' },
              { key: 'pet', label: 'Pet', render: (row) => row.petSnapshot?.name || 'Unknown' },
              { key: 'ownerReportedUrgency', label: 'Urgency' },
              { key: 'createdAt', label: 'Created', render: (row) => formatDateTime(row.createdAt) },
              { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
            ]}
            rows={items.map((e) => ({ id: e.emergencyRequestId, ...e }))}
            getRowLink={(row) => `/admin/emergencies/${row.emergencyRequestId}`}
          />
          <AdminPagination pagination={pagination} onPageChange={handlePageChange} />
        </>
      )}
    </div>
  );
}
