import { useAuth } from '../../context/AuthContext';
import { DashboardSection } from '../../components/dashboard/DashboardSection';
import { DashboardStatCard } from '../../components/dashboard/DashboardStatCard';
import { ErrorMessage } from '../../components/common/ErrorMessage';
import { useOwnerDashboardStats } from '../../hooks/useOwnerDashboardStats';

export function OwnerDashboard() {
  const { user } = useAuth();
  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'there';
  const { stats, isLoading, loadError, refresh } = useOwnerDashboardStats();

  const statValue = (count) => (isLoading ? '…' : count);

  return (
    <div className="owner-dashboard">
      <header className="owner-dashboard__header">
        <div>
          <h2>Welcome, {displayName}</h2>
          <p>Pet Owner</p>
        </div>
      </header>

      {loadError && (
        <ErrorMessage
          message={loadError.message}
          details={loadError.details}
          requestId={loadError.requestId}
          onRetry={refresh}
        />
      )}

      <DashboardSection title="Overview">
        <div className="owner-dashboard__grid">
          <DashboardStatCard
            label="My Pets"
            value={statValue(stats.totalPets)}
            description="Registered pets on your Pet Passport."
          />
          <DashboardStatCard
            label="Total Appointments"
            value={statValue(stats.totalAppointments)}
            description="All appointments you've ever booked."
          />
          <DashboardStatCard
            label="Upcoming Appointments"
            value={statValue(stats.upcomingAppointments)}
            description="Requested or confirmed appointments ahead."
          />
          <DashboardStatCard
            label="Pending Requests"
            value={statValue(stats.pendingAppointments)}
            description="Awaiting confirmation from a clinic."
          />
          <DashboardStatCard
            label="Active Emergencies"
            value={statValue(stats.activeEmergencies)}
            description="Emergency requests currently in progress."
          />
        </div>
      </DashboardSection>
    </div>
  );
}
