export function DashboardSection({ title, children }) {
  return (
    <section className="dashboard-section" aria-labelledby={`${title}-heading`}>
      <h3 id={`${title}-heading`}>{title}</h3>
      {children}
    </section>
  );
}
