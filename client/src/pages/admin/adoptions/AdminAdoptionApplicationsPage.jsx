import { useCallback, useEffect, useState } from 'react';
import { adminAdoptionService } from '../../../services/adminAdoptionService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { EmptyState } from '../../../components/common/EmptyState';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader';
import { AdminFilterBar } from '../../../components/admin/AdminFilterBar';
import { AdminStatusFilter } from '../../../components/admin/AdminStatusFilter';
import { AdminDataTable } from '../../../components/admin/AdminDataTable';
import { AdminPagination } from '../../../components/admin/AdminPagination';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { useAdoptionRealtime } from '../../../hooks/useAdoptionRealtime';

const STATUS_OPTIONS = [
  { value: 'submitted', label: 'Submitted' },
  { value: 'under_review', label: 'Under review' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' },
];

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Please review the filters.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access adoption moderation.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load applications right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

export function AdminAdoptionApplicationsPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const buildParams = (targetPage) => ({
    page: targetPage,
    limit: 25,
    search: search || undefined,
    status: status || undefined,
  });

  const loadApplications = async (params) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminAdoptionService.listAdoptionApplications(params);
      setItems(Array.isArray(result.items) ? result.items : []);
      setPagination(result.pagination);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadApplications({ page: 1, limit: 25 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useAdoptionRealtime(
    useCallback(() => {
      loadApplications(buildParams(page));
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, search, status])
  );

  const applyFilters = () => {
    setPage(1);
    loadApplications(buildParams(1));
  };

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    loadApplications(buildParams(nextPage));
  };

  return (
    <div className="admin-page">
      <AdminPageHeader title="Adoption Applications" description="Monitor adoption applications platform-wide." />

      <AdminFilterBar onSubmit={applyFilters}>
        <div className="form-field">
          <label htmlFor="adoption-application-search">Search</label>
          <input
            id="adoption-application-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Application ID"
          />
        </div>
        <AdminStatusFilter
          id="adoption-application-status"
          label="Status"
          value={status}
          onChange={setStatus}
          options={STATUS_OPTIONS}
        />
        <button type="submit" className="btn btn--primary">
          Apply Filters
        </button>
      </AdminFilterBar>

      {isLoading && <AppLoader label="Loading adoption applications..." />}

      {!isLoading && loadError && (
        <ErrorMessage
          message={loadError.message}
          details={loadError.details}
          requestId={loadError.requestId}
          onRetry={() => loadApplications(buildParams(page))}
        />
      )}

      {!isLoading && !loadError && items.length === 0 && (
        <EmptyState title="No adoption applications found" message="Try adjusting your search or filters." />
      )}

      {!isLoading && !loadError && items.length > 0 && (
        <>
          <AdminDataTable
            caption="Adoption applications"
            columns={[
              { key: 'adoptionApplicationId', label: 'Application ID' },
              {
                key: 'applicant',
                label: 'Applicant',
                render: (row) => row.applicantSnapshot?.firstName
                  ? `${row.applicantSnapshot.firstName} ${row.applicantSnapshot.lastName}`
                  : 'Unknown',
              },
              { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
            ]}
            rows={items.map((a) => ({ id: a.adoptionApplicationId, ...a }))}
            getRowLink={(row) => `/admin/adoptions/applications/${row.adoptionApplicationId}`}
          />
          <AdminPagination pagination={pagination} onPageChange={handlePageChange} />
        </>
      )}
    </div>
  );
}
