import { useCallback, useEffect, useState } from 'react';
import { adminClinicService } from '../../../services/adminClinicService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { EmptyState } from '../../../components/common/EmptyState';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader';
import { AdminFilterBar } from '../../../components/admin/AdminFilterBar';
import { AdminStatusFilter } from '../../../components/admin/AdminStatusFilter';
import { AdminDataTable } from '../../../components/admin/AdminDataTable';
import { AdminPagination } from '../../../components/admin/AdminPagination';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { useVerificationRealtime } from '../../../hooks/useVerificationRealtime';

const VERIFICATION_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'suspended', label: 'Suspended' },
];

const OPERATIONAL_OPTIONS = [
  { value: 'open', label: 'Open' },
  { value: 'closed', label: 'Closed' },
  { value: 'temporarily_closed', label: 'Temporarily Closed' },
];

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access clinic management.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load clinics right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

export function AdminClinicsPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [search, setSearch] = useState('');
  const [verificationStatus, setVerificationStatus] = useState('');
  const [operationalStatus, setOperationalStatus] = useState('');
  const [page, setPage] = useState(1);

  const loadClinics = async (params) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminClinicService.listAllClinics(params);
      setItems(Array.isArray(result.items) ? result.items : []);
      setPagination(result.pagination);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadClinics({ page: 1, limit: 25 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const buildParams = (targetPage) => ({
    page: targetPage,
    limit: 25,
    search: search || undefined,
    verificationStatus: verificationStatus || undefined,
    operationalStatus: operationalStatus || undefined,
  });

  useVerificationRealtime(
    useCallback(() => {
      loadClinics(buildParams(page));
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, search, verificationStatus, operationalStatus])
  );

  const applyFilters = () => {
    setPage(1);
    loadClinics(buildParams(1));
  };

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    loadClinics(buildParams(nextPage));
  };

  return (
    <div className="admin-page">
      <AdminPageHeader title="Clinics" description="Review and manage registered clinics." />

      <AdminFilterBar onSubmit={applyFilters}>
        <div className="form-field">
          <label htmlFor="clinic-search">Search</label>
          <input
            id="clinic-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Clinic ID or name"
          />
        </div>
        <AdminStatusFilter
          id="clinic-verification"
          label="Verification"
          value={verificationStatus}
          onChange={setVerificationStatus}
          options={VERIFICATION_OPTIONS}
        />
        <AdminStatusFilter
          id="clinic-operational"
          label="Operational status"
          value={operationalStatus}
          onChange={setOperationalStatus}
          options={OPERATIONAL_OPTIONS}
        />
        <button type="submit" className="btn btn--primary">
          Apply Filters
        </button>
      </AdminFilterBar>

      {isLoading && <AppLoader label="Loading clinics..." />}

      {!isLoading && loadError && (
        <ErrorMessage
          message={loadError.message}
          details={loadError.details}
          requestId={loadError.requestId}
          onRetry={() => loadClinics(buildParams(page))}
        />
      )}

      {!isLoading && !loadError && items.length === 0 && (
        <EmptyState title="No clinics found" message="Try adjusting your search or filters." />
      )}

      {!isLoading && !loadError && items.length > 0 && (
        <>
          <AdminDataTable
            caption="Registered clinics"
            columns={[
              { key: 'clinicId', label: 'Clinic ID' },
              { key: 'name', label: 'Name' },
              {
                key: 'verificationStatus',
                label: 'Verification',
                render: (row) => <StatusBadge status={row.verificationStatus} />,
              },
              {
                key: 'operationalStatus',
                label: 'Operational',
                render: (row) => <StatusBadge status={row.operationalStatus} />,
              },
            ]}
            rows={items.map((c) => ({ id: c.clinicId, ...c }))}
            getRowLink={(row) => `/admin/clinics/all/${row.clinicId}`}
          />
          <AdminPagination pagination={pagination} onPageChange={handlePageChange} />
        </>
      )}
    </div>
  );
}
