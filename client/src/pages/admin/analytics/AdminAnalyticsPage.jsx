import { useEffect, useState } from 'react';
import { adminAnalyticsService } from '../../../services/adminAnalyticsService';
import { AppLoader } from '../../../components/common/AppLoader';
import { ErrorMessage } from '../../../components/common/ErrorMessage';
import { EmptyState } from '../../../components/common/EmptyState';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader';
import { AdminDateRangeFilter } from '../../../components/admin/AdminDateRangeFilter';
import { AdminSummaryCard } from '../../../components/admin/AdminSummaryCard';
import { AdminBarChart } from '../../../components/admin/AdminBarChart';
import { AdminLineChart } from '../../../components/admin/AdminLineChart';

function friendlyErrorFor(error) {
  if (!error) return null;
  const messages = {
    400: error.message || 'Please review the date range.',
    401: 'Your session has expired. Please sign in again.',
    403: 'Your account cannot access analytics.',
    429: 'Too many requests. Please wait and try again.',
  };
  if (error.status && messages[error.status]) {
    return { ...error, message: messages[error.status] };
  }
  if (error.status && error.status >= 500) {
    return { ...error, message: 'Unable to load analytics right now. Please try again later.' };
  }
  if (!error.status) {
    return { ...error, message: 'Unable to reach the server. Check your connection and try again.' };
  }
  return error;
}

const toBarData = (obj) =>
  obj ? Object.entries(obj).map(([label, value]) => ({ label, value: Number(value) || 0 })) : [];

export function AdminAnalyticsPage() {
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });

  const [userGrowth, setUserGrowth] = useState(null);
  const [appointmentAnalytics, setAppointmentAnalytics] = useState(null);
  const [emergencyAnalytics, setEmergencyAnalytics] = useState(null);
  const [marketplaceAnalytics, setMarketplaceAnalytics] = useState(null);
  const [verificationAnalytics, setVerificationAnalytics] = useState(null);
  const [trends, setTrends] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const loadAnalytics = async (range) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const params = { startDate: range.startDate || undefined, endDate: range.endDate || undefined };
      const [growth, appointments, emergencies, marketplace, verifications, trendData] = await Promise.all([
        adminAnalyticsService.getUserGrowth(params),
        adminAnalyticsService.getAppointmentAnalytics(params),
        adminAnalyticsService.getEmergencyAnalytics(params),
        adminAnalyticsService.getMarketplaceAnalytics(),
        adminAnalyticsService.getVerificationAnalytics(),
        adminAnalyticsService.getTrends(params),
      ]);
      setUserGrowth(growth);
      setAppointmentAnalytics(appointments);
      setEmergencyAnalytics(emergencies);
      setMarketplaceAnalytics(marketplace);
      setVerificationAnalytics(verifications);
      setTrends(trendData);
    } catch (error) {
      setLoadError(friendlyErrorFor(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics(dateRange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleApply = () => {
    loadAnalytics(dateRange);
  };

  return (
    <div className="admin-page">
      <AdminPageHeader title="Analytics" description="Platform usage and activity analytics." />

      <AdminDateRangeFilter
        startDate={dateRange.startDate}
        endDate={dateRange.endDate}
        onChange={setDateRange}
        onApply={handleApply}
      />

      {isLoading && <AppLoader label="Loading analytics..." />}

      {!isLoading && loadError && (
        <ErrorMessage
          message={loadError.message}
          details={loadError.details}
          requestId={loadError.requestId}
          onRetry={() => loadAnalytics(dateRange)}
        />
      )}

      {!isLoading && !loadError && (
        <>
          <section className="admin-page__section">
            <h3>User Growth</h3>
            {userGrowth?.series?.length > 0 ? (
              <AdminLineChart
                title="New users over time"
                series={userGrowth.series.map((s) => ({ period: s.period, value: s.total }))}
              />
            ) : (
              <EmptyState title="No user growth data" message="No data available for the selected period." />
            )}
          </section>

          <section className="admin-page__section">
            <h3>Verification Status</h3>
            {verificationAnalytics ? (
              <div className="admin-dashboard__grid">
                <AdminSummaryCard label="Pending Veterinarians" value={verificationAnalytics.veterinarians?.pending ?? 0} />
                <AdminSummaryCard label="Pending Providers" value={verificationAnalytics.providers?.pending ?? 0} />
                <AdminSummaryCard label="Pending Clinics" value={verificationAnalytics.clinics?.pending ?? 0} />
                <AdminSummaryCard label="Approved Veterinarians" value={verificationAnalytics.veterinarians?.approved ?? 0} />
                <AdminSummaryCard label="Approved Providers" value={verificationAnalytics.providers?.approved ?? 0} />
                <AdminSummaryCard label="Approved Clinics" value={verificationAnalytics.clinics?.approved ?? 0} />
              </div>
            ) : (
              <EmptyState title="No verification data" message="No verification analytics available." />
            )}
          </section>

          <section className="admin-page__section">
            <h3>Appointment Activity</h3>
            {appointmentAnalytics ? (
              <>
                <div className="admin-dashboard__grid">
                  <AdminSummaryCard
                    label="Completion Rate"
                    value={`${((appointmentAnalytics.completionRate || 0) * 100).toFixed(1)}%`}
                  />
                  <AdminSummaryCard
                    label="Cancellation Rate"
                    value={`${((appointmentAnalytics.cancellationRate || 0) * 100).toFixed(1)}%`}
                  />
                  <AdminSummaryCard
                    label="No-show Rate"
                    value={`${((appointmentAnalytics.noShowRate || 0) * 100).toFixed(1)}%`}
                  />
                </div>
                <AdminBarChart title="Appointments by status" data={toBarData(appointmentAnalytics.byStatus)} />
              </>
            ) : (
              <EmptyState title="No appointment data" message="No appointment analytics available." />
            )}
          </section>

          <section className="admin-page__section">
            <h3>Emergency Activity</h3>
            {emergencyAnalytics ? (
              <>
                <p className="pet-form__notice">{emergencyAnalytics.urgencyDisclaimer}</p>
                <AdminBarChart title="Emergency requests by status" data={toBarData(emergencyAnalytics.byStatus)} />
                <AdminBarChart
                  title="Emergency requests by owner-reported urgency"
                  data={toBarData(emergencyAnalytics.byOwnerReportedUrgency)}
                />
              </>
            ) : (
              <EmptyState title="No emergency data" message="No emergency analytics available." />
            )}
          </section>

          <section className="admin-page__section">
            <h3>Marketplace Activity</h3>
            {marketplaceAnalytics ? (
              <>
                <div className="admin-dashboard__grid">
                  <AdminSummaryCard label="Total Reviews" value={marketplaceAnalytics.reviews?.count ?? 0} />
                  <AdminSummaryCard
                    label="Average Rating"
                    value={marketplaceAnalytics.reviews?.averageRating?.toFixed?.(1) ?? '—'}
                  />
                </div>
                <AdminBarChart
                  title="Service listings by category"
                  data={toBarData(marketplaceAnalytics.serviceListingsByCategory)}
                />
                <AdminBarChart title="Bookings by status" data={toBarData(marketplaceAnalytics.bookingsByStatus)} />
                <AdminBarChart
                  title="Adoption listings by status"
                  data={toBarData(marketplaceAnalytics.adoptionListingsByStatus)}
                />
              </>
            ) : (
              <EmptyState title="No marketplace data" message="No marketplace analytics available." />
            )}
          </section>

          <section className="admin-page__section">
            <h3>Platform Trends</h3>
            {trends?.series?.length > 0 ? (
              <AdminLineChart
                title="New users over time"
                series={trends.series.map((s) => ({ period: s.period, value: s.newUsers }))}
              />
            ) : (
              <EmptyState title="No trend data" message="No data available for the selected period." />
            )}
          </section>
        </>
      )}
    </div>
  );
}
