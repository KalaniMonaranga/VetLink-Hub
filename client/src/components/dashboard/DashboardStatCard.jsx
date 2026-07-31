export function DashboardStatCard({ label, value, description }) {
  return (
    <div className="dashboard-stat-card">
      <span className="dashboard-stat-card__label">{label}</span>
      <span className="dashboard-stat-card__value">{value}</span>
      {description && <span className="dashboard-stat-card__description">{description}</span>}
    </div>
  );
}
