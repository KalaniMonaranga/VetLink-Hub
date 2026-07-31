import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { adminReportService } from '../../../services/adminReportService';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { REPORT_TYPE_OPTIONS } from '../../../config/reportConstants';

const MAX_RANGE_DAYS = 366;

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Please review the highlighted fields.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot generate reports.',
    429: 'Too many report requests. Please wait a moment and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to generate this report right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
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

export function AdminReportCreatePage() {
  const navigate = useNavigate();

  const [reportType, setReportType] = useState('');
  const [format, setFormat] = useState('json');
  const [interval, setInterval] = useState('day');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const submissionInFlight = useRef(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submissionInFlight.current) return;

    const errors = {};
    if (!reportType) errors.reportType = 'Report type is required';
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      if (end < start) {
        errors.endDate = 'End date must be on or after start date';
      } else if ((end - start) / (1000 * 60 * 60 * 24) > MAX_RANGE_DAYS) {
        errors.endDate = `Date range cannot exceed ${MAX_RANGE_DAYS} days`;
      }
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    submissionInFlight.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const payload = {
        reportType,
        format,
        interval,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      };
      const result = await adminReportService.generateReport(payload);

      if (result.format === 'csv') {
        downloadBlob(result.blob, `vetlink-report-${reportType}.csv`);
        navigate('/admin/reports', { state: { reportGenerated: true } });
      } else {
        navigate(`/admin/reports/${result.report.reportId}`, { state: { reportGenerated: true } });
      }
    } catch (error) {
      setSubmitError(friendlyErrorFor(error));
    } finally {
      setIsSubmitting(false);
      submissionInFlight.current = false;
    }
  };

  return (
    <div className="admin-page">
      <Link to="/admin/reports" className="pet-form__back-link">
        Back to Reports
      </Link>

      <div className="add-pet-page__header">
        <h2>Generate Report</h2>
        <p>Select a report type, format, and optional date range.</p>
      </div>

      <form className="pet-form" onSubmit={handleSubmit} noValidate>
        {submitError && (
          <ErrorMessage message={submitError.message} details={submitError.details} requestId={submitError.requestId} />
        )}

        <div className="form-field">
          <label htmlFor="report-type-select">Report type</label>
          <select
            id="report-type-select"
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            aria-invalid={Boolean(fieldErrors.reportType)}
            required
          >
            <option value="" disabled>
              Select report type
            </option>
            {REPORT_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {fieldErrors.reportType && <span className="form-field__error">{fieldErrors.reportType}</span>}
        </div>

        <div className="pet-form__grid">
          <div className="form-field">
            <label htmlFor="report-format-select">Format</label>
            <select id="report-format-select" value={format} onChange={(e) => setFormat(e.target.value)}>
              <option value="json">JSON</option>
              <option value="csv">CSV</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="report-interval-select">Interval</label>
            <select id="report-interval-select" value={interval} onChange={(e) => setInterval(e.target.value)}>
              <option value="day">Day</option>
              <option value="week">Week</option>
              <option value="month">Month</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="report-start-date">Start date (optional)</label>
            <input
              id="report-start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="report-end-date">End date (optional)</label>
            <input
              id="report-end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-invalid={Boolean(fieldErrors.endDate)}
            />
            {fieldErrors.endDate && <span className="form-field__error">{fieldErrors.endDate}</span>}
          </div>
        </div>

        <div className="pet-form__actions">
          <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
            {isSubmitting ? 'Generating...' : 'Generate Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
