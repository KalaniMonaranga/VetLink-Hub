import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminReportService } from '../../../services/adminReportService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { AdminDetailSection } from '../../../components/admin/AdminDetailSection';
import { REPORT_TYPE_OPTIONS } from '../../../config/reportConstants';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access this report.',
    404: 'This report was not found.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load this report right now. Please try again later.' };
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

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function AdminReportDetailsPage() {
  const { reportId } = useParams();

  const [report, setReport] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(null);

  const loadReport = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await adminReportService.getReport(reportId);
      setReport(result);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportId]);

  const handleDownload = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    setDownloadError(null);
    try {
      const result = await adminReportService.exportReport(reportId, report.format);
      if (result.format === 'csv') {
        downloadBlob(result.blob, `vetlink-report-${reportId}.csv`);
      }
    } catch (error) {
      setDownloadError(friendlyErrorFor(error));
    } finally {
      setIsDownloading(false);
    }
  };

  if (isLoading) {
    return <AppLoader label="Loading report..." />;
  }

  if (loadError) {
    return (
      <ErrorMessage
        message={loadError.message}
        details={loadError.details}
        requestId={loadError.requestId}
        onRetry={loadReport}
      />
    );
  }

  const rows = report.summary?.rows || [];

  return (
    <div className="admin-page">
      <Link to="/admin/reports" className="pet-form__back-link">
        Back to Reports
      </Link>

      <header className="admin-page-header">
        <div>
          <h2>{REPORT_TYPE_OPTIONS.find((o) => o.value === report.reportType)?.label || report.reportType}</h2>
          <p className="admin-page__id">{report.reportId}</p>
        </div>
        <StatusBadge status={report.status} />
      </header>

      <AdminDetailSection
        title="Report Information"
        fields={[
          { label: 'Format', value: report.format?.toUpperCase() },
          { label: 'Interval', value: report.parameters?.interval },
          { label: 'Start Date', value: report.parameters?.startDate ? formatDateTime(report.parameters.startDate) : 'Not set' },
          { label: 'End Date', value: report.parameters?.endDate ? formatDateTime(report.parameters.endDate) : 'Not set' },
          { label: 'Row Count', value: report.rowCount },
          { label: 'Generated', value: formatDateTime(report.generatedAt) },
          {
            label: 'Requested By',
            value: report.requestedBySnapshot
              ? `${report.requestedBySnapshot.firstName} ${report.requestedBySnapshot.lastName}`
              : null,
          },
        ]}
      />

      {report.status === 'failed' && report.failureReason && (
        <AdminDetailSection title="Failure Reason" fields={[{ label: 'Reason', value: report.failureReason }]} />
      )}

      {rows.length > 0 && (
        <section className="admin-page__section">
          <h3>Report Data</h3>
          <div className="admin-data-table__wrapper">
            <table className="admin-data-table">
              <caption className="sr-only">Report rows</caption>
              <thead>
                <tr>
                  {Object.keys(rows[0]).map((key) => (
                    <th key={key} scope="col">
                      {key}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={index}>
                    {Object.keys(rows[0]).map((key) => (
                      <td key={key} data-label={key}>
                        {typeof row[key] === 'object' ? JSON.stringify(row[key]) : String(row[key] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {report.format === 'csv' && (
        <div className="pet-form__actions">
          <button type="button" className="btn btn--primary" onClick={handleDownload} disabled={isDownloading}>
            {isDownloading ? 'Downloading...' : 'Download CSV'}
          </button>
          {downloadError && (
            <ErrorMessage
              message={downloadError.message}
              details={downloadError.details}
              requestId={downloadError.requestId}
            />
          )}
        </div>
      )}
    </div>
  );
}
