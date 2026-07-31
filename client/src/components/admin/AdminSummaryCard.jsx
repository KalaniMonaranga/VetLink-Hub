export function AdminSummaryCard({ label, value, description }) {
  return (
    <div className="admin-summary-card">
      <span className="admin-summary-card__label">{label}</span>
      <span className="admin-summary-card__value">{value}</span>
      {description && <span className="admin-summary-card__description">{description}</span>}
    </div>
  );
}
