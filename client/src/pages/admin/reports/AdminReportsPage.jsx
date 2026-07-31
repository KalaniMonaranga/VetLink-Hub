import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminReportService } from '../../../services/adminReportService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { EmptyState } from '../../../components/common/EmptyState';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader';
import { AdminFilterBar } from '../../../components/admin/AdminFilterBar';
import { AdminStatusFilter } from '../../../components/admin/AdminStatusFilter';
import { AdminDataTable } from '../../../components/admin/AdminDataTable';
import { AdminPagination } from '../../../components/admin/AdminPagination';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { REPORT_TYPE_OPTIONS } from '../../../config/reportConstants';

const FORMAT_OPTIONS = [
  { value: 'json', label: 'JSON' },
  { value: 'csv', label: 'CSV' },
];

const STATUS_OPTIONS = [
  { value: 'generating', label: 'Generating' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
];

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Please review the filters.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access system reports.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load reports right now. Please try again later.' };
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

export function AdminReportsPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [reportType, setReportType] = useState('');
  const [format, setFormat] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const buildParams = (targetPage) => ({
    page: targetPage,
    limit: 25,
    reportType: reportType || undefined,
    format: format || undefined,
    status: status || undefined,
  });

  const loadReports = async (params) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminReportService.listReports(params);
      setItems(Array.isArray(result.items) ? result.items : []);
      setPagination(result.pagination);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReports({ page: 1, limit: 25 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyFilters = () => {
    setPage(1);
    loadReports(buildParams(1));
  };

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    loadReports(buildParams(nextPage));
  };

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="System Reports"
        description="Generate and download system reports."
        actions={
          <Link to="/admin/reports/new" className="btn btn--primary">
            Generate Report
          </Link>
        }
      />

      <AdminFilterBar onSubmit={applyFilters}>
        <AdminStatusFilter
          id="report-type"
          label="Report type"
          value={reportType}
          onChange={setReportType}
          options={REPORT_TYPE_OPTIONS}
        />
        <AdminStatusFilter id="report-format" label="Format" value={format} onChange={setFormat} options={FORMAT_OPTIONS} />
        <AdminStatusFilter id="report-status" label="Status" value={status} onChange={setStatus} options={STATUS_OPTIONS} />
        <button type="submit" className="btn btn--primary">
          Apply Filters
        </button>
      </AdminFilterBar>

      {isLoading && <AppLoader label="Loading reports..." />}

      {!isLoading && loadError && (
        <ErrorMessage
          message={loadError.message}
          details={loadError.details}
          requestId={loadError.requestId}
          onRetry={() => loadReports(buildParams(page))}
        />
      )}

      {!isLoading && !loadError && items.length === 0 && (
        <EmptyState
          title="No reports generated yet"
          message="Generate your first system report."
          actionLabel="Generate Report"
          actionTo="/admin/reports/new"
        />
      )}

      {!isLoading && !loadError && items.length > 0 && (
        <>
          <AdminDataTable
            caption="System reports"
            columns={[
              { key: 'reportId', label: 'Report ID' },
              {
                key: 'reportType',
                label: 'Type',
                render: (row) => REPORT_TYPE_OPTIONS.find((o) => o.value === row.reportType)?.label || row.reportType,
              },
              { key: 'format', label: 'Format' },
              { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
              { key: 'generatedAt', label: 'Generated', render: (row) => formatDateTime(row.generatedAt) },
            ]}
            rows={items.map((r) => ({ id: r.reportId, ...r }))}
            getRowLink={(row) => `/admin/reports/${row.reportId}`}
          />
          <AdminPagination pagination={pagination} onPageChange={handlePageChange} />
        </>
      )}
    </div>
  );
}
