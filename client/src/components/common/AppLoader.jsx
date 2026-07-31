export function AppLoader({ label = 'Loading...' }) {
  return (
    <div className="app-loader" role="status" aria-live="polite">
      <span className="app-loader__spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
