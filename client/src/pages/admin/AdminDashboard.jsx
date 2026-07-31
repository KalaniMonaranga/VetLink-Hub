import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS } from '../../config/roles';
import { adminDashboardService } from '../../services/adminDashboardService';
import { AppLoader } from '../../components/common/AppLoader';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { EmptyState } from '../../components/common/EmptyState';
import { AdminSummaryCard } from '../../components/admin/AdminSummaryCard';
import { DashboardSection } from '../../components/dashboard/DashboardSection';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access administrator analytics.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load dashboard data right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

function formatDateTime(value) {
  if (!value) return 'Unknown time';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Unknown time';
  return parsed.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function AdminDashboard() {
  const { user } = useAuth();
  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'there';

  const [summary, setSummary] = useState(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState(true);
  const [summaryError, setSummaryError] = useState(null);

  const [recentActivity, setRecentActivity] = useState([]);
  const [isLoadingActivity, setIsLoadingActivity] = useState(true);
  const [activityError, setActivityError] = useState(null);

  const loadSummary = async () => {
    setIsLoadingSummary(true);
    setSummaryError(null);
    try {
      const result = await adminDashboardService.getSummary();
      setSummary(result);
    } catch (error) {
      setSummaryError(friendlyErrorFor(error));
    } finally {
      setIsLoadingSummary(false);
    }
  };

  const loadActivity = async () => {
    setIsLoadingActivity(true);
    setActivityError(null);
    try {
      const items = await adminDashboardService.getRecentActivity(10);
      setRecentActivity(Array.isArray(items) ? items : []);
    } catch (error) {
      setActivityError(friendlyErrorFor(error));
    } finally {
      setIsLoadingActivity(false);
    }
  };

  useEffect(() => {
    loadSummary();
    loadActivity();
  }, []);

  const pendingVerifications =
    (summary?.verifications?.pendingVeterinarians || 0) + (summary?.verifications?.pendingProviders || 0);

  return (
    <div className="admin-dashboard">
      <header className="admin-dashboard__header">
        <div>
          <h2>Welcome, {displayName}</h2>
          <p>{ROLE_LABELS[user?.role] || 'Administrator'}</p>
        </div>
      </header>

      <DashboardSection title="Overview">
        {isLoadingSummary && <AppLoader label="Loading dashboard summary..." />}

        {!isLoadingSummary && summaryError && (
          <ErrorMessage
            message={summaryError.message}
            details={summaryError.details}
            requestId={summaryError.requestId}
            onRetry={loadSummary}
          />
        )}

        {!isLoadingSummary && !summaryError && summary && (
          <div className="admin-dashboard__grid">
            <AdminSummaryCard label="Total Users" value={summary.users?.total ?? '—'} />
            <AdminSummaryCard label="Pet Owners" value={summary.users?.owners ?? '—'} />
            <AdminSummaryCard label="Veterinarians" value={summary.users?.veterinarians ?? '—'} />
            <AdminSummaryCard label="Service Providers" value={summary.users?.serviceProviders ?? '—'} />
            <AdminSummaryCard label="Pending Verifications" value={pendingVerifications} />
            <AdminSummaryCard label="Active Clinics" value={summary.clinics?.total ?? '—'} />
            <AdminSummaryCard label="Appointments" value={summary.appointments?.total ?? '—'} />
            <AdminSummaryCard label="Emergency Requests" value={summary.emergencyRequests?.total ?? '—'} />
            <AdminSummaryCard label="Service Bookings" value={summary.serviceBookings?.total ?? '—'} />
            <AdminSummaryCard
              label="Adoption Applications"
              value={summary.adoptionApplications?.total ?? '—'}
            />
          </div>
        )}
      </DashboardSection>

      {pendingVerifications > 0 && (
        <DashboardSection title="Pending Actions">
          <div className="admin-dashboard__grid">
            <AdminSummaryCard
              label="Verification Queue"
              value={pendingVerifications}
              description="Veterinarian and provider applications awaiting review."
            />
          </div>
          <Link to="/admin/verifications" className="btn btn--primary">
            Review Verification Queue
          </Link>
        </DashboardSection>
      )}

      <DashboardSection title="Recent Activity">
        {isLoadingActivity && <AppLoader label="Loading recent activity..." />}

        {!isLoadingActivity && activityError && (
          <ErrorMessage
            message={activityError.message}
            details={activityError.details}
            requestId={activityError.requestId}
            onRetry={loadActivity}
          />
        )}

        {!isLoadingActivity && !activityError && recentActivity.length === 0 && (
          <EmptyState title="No recent activity" message="Administrative actions will appear here." />
        )}

        {!isLoadingActivity && !activityError && recentActivity.length > 0 && (
          <ul className="admin-activity-list">
            {recentActivity.map((entry) => (
              <li key={entry.auditLogId} className="admin-activity-list__item">
                <span className="admin-activity-list__description">{entry.description}</span>
                <span className="admin-activity-list__meta">
                  {entry.actorSnapshot?.firstName} {entry.actorSnapshot?.lastName} &middot;{' '}
                  {formatDateTime(entry.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </DashboardSection>

      <DashboardSection title="Management">
        <div className="admin-dashboard__grid">
          <Link to="/admin/verifications" className="admin-summary-card admin-summary-card--link">
            <span className="admin-summary-card__label">Verifications</span>
            <span className="admin-summary-card__description">
              Approve or reject veterinarian and provider applications.
            </span>
          </Link>
          <Link to="/admin/users" className="admin-summary-card admin-summary-card--link">
            <span className="admin-summary-card__label">Users</span>
            <span className="admin-summary-card__description">
              View and manage platform user accounts.
            </span>
          </Link>
          <Link to="/admin/clinics/all" className="admin-summary-card admin-summary-card--link">
            <span className="admin-summary-card__label">Clinics</span>
            <span className="admin-summary-card__description">
              Review and manage registered clinics.
            </span>
          </Link>
          <Link to="/admin/analytics" className="admin-summary-card admin-summary-card--link">
            <span className="admin-summary-card__label">Analytics</span>
            <span className="admin-summary-card__description">Platform usage and activity analytics.</span>
          </Link>
          <Link to="/admin/audit-logs" className="admin-summary-card admin-summary-card--link">
            <span className="admin-summary-card__label">Audit Logs</span>
            <span className="admin-summary-card__description">
              Review administrative and system actions.
            </span>
          </Link>
          <Link to="/admin/reports" className="admin-summary-card admin-summary-card--link">
            <span className="admin-summary-card__label">Reports</span>
            <span className="admin-summary-card__description">Generate and download system reports.</span>
          </Link>
        </div>
      </DashboardSection>
    </div>
  );
}
