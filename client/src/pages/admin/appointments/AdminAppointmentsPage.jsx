import { useEffect, useState } from 'react';
import { adminAppointmentService } from '../../../services/adminAppointmentService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { EmptyState } from '../../../components/common/EmptyState';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader';
import { AdminFilterBar } from '../../../components/admin/AdminFilterBar';
import { AdminStatusFilter } from '../../../components/admin/AdminStatusFilter';
import { AdminDataTable } from '../../../components/admin/AdminDataTable';
import { AdminPagination } from '../../../components/admin/AdminPagination';
import { AdminDateRangeFilter } from '../../../components/admin/AdminDateRangeFilter';
import { StatusBadge } from '../../../components/common/StatusBadge';

const STATUS_OPTIONS = [
  { value: 'requested', label: 'Requested' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled_by_owner', label: 'Cancelled by owner' },
  { value: 'cancelled_by_clinic', label: 'Cancelled by clinic' },
  { value: 'completed', label: 'Completed' },
  { value: 'no_show', label: 'No-show' },
];

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Please review the filters.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access appointment monitoring.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load appointments right now. Please try again later.' };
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

export function AdminAppointmentsPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [page, setPage] = useState(1);

  const buildParams = (targetPage) => ({
    page: targetPage,
    limit: 25,
    search: search || undefined,
    status: status || undefined,
    startDate: dateRange.startDate || undefined,
    endDate: dateRange.endDate || undefined,
  });

  const loadAppointments = async (params) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminAppointmentService.listAppointments(params);
      setItems(Array.isArray(result.items) ? result.items : []);
      setPagination(result.pagination);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAppointments({ page: 1, limit: 25 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyFilters = () => {
    setPage(1);
    loadAppointments(buildParams(1));
  };

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    loadAppointments(buildParams(nextPage));
  };

  return (
    <div className="admin-page">
      <AdminPageHeader title="Appointments" description="Monitor appointments across all clinics." />

      <AdminFilterBar onSubmit={applyFilters}>
        <div className="form-field">
          <label htmlFor="appointment-search">Search</label>
          <input
            id="appointment-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Appointment ID"
          />
        </div>
        <AdminStatusFilter id="appointment-status" label="Status" value={status} onChange={setStatus} options={STATUS_OPTIONS} />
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

      {isLoading && <AppLoader label="Loading appointments..." />}

      {!isLoading && loadError && (
        <ErrorMessage
          message={loadError.message}
          details={loadError.details}
          requestId={loadError.requestId}
          onRetry={() => loadAppointments(buildParams(page))}
        />
      )}

      {!isLoading && !loadError && items.length === 0 && (
        <EmptyState title="No appointments found" message="Try adjusting your search or filters." />
      )}

      {!isLoading && !loadError && items.length > 0 && (
        <>
          <AdminDataTable
            caption="Appointments"
            columns={[
              { key: 'appointmentId', label: 'Appointment ID' },
              { key: 'pet', label: 'Pet', render: (row) => row.petSnapshot?.name || 'Unknown' },
              { key: 'clinic', label: 'Clinic', render: (row) => row.clinicSnapshot?.name || 'Unknown' },
              { key: 'scheduledStart', label: 'Scheduled Start', render: (row) => formatDateTime(row.scheduledStart) },
              { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
            ]}
            rows={items.map((a) => ({ id: a.appointmentId, ...a }))}
            getRowLink={(row) => `/admin/appointments/${row.appointmentId}`}
          />
          <AdminPagination pagination={pagination} onPageChange={handlePageChange} />
        </>
      )}
    </div>
  );
}
