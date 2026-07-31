import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DashboardSection } from '../../components/dashboard/DashboardSection';
import { DashboardStatCard } from '../../components/dashboard/DashboardStatCard';

export function OwnerDashboard() {
  const { user } = useAuth();
  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'there';

  return (
    <div className="owner-dashboard">
      <header className="owner-dashboard__header">
        <div>
          <h2>Welcome, {displayName}</h2>
          <p>Pet Owner</p>
        </div>
        {user?.accountStatus && <StatusBadge status={user.accountStatus} />}
      </header>

      <DashboardSection title="Overview">
        <div className="owner-dashboard__grid">
          <DashboardStatCard
            label="My Pets"
            value="Manage"
            description="View and manage your registered pets."
          />
          <DashboardStatCard
            label="Health Roadmap"
            value="View"
            description="Track vaccination and health milestones per pet."
          />
          <DashboardStatCard
            label="Appointments"
            value="Manage"
            description="Book and review clinic appointments."
          />
          <DashboardStatCard
            label="Emergency Assistance"
            value="Request"
            description="Find emergency-capable clinics near you."
          />
        </div>
      </DashboardSection>
    </div>
  );
}
