export function NearbyProviderEmptyState({ radiusKm, onIncreaseRadius }) {
  return (
    <div className="empty-state">
      <h3>No providers found</h3>
      <p>
        No approved Service Providers were found within {radiusKm} km. Increase the search radius
        or change the service category.
      </p>
      {onIncreaseRadius && (
        <button type="button" className="btn btn--secondary" onClick={onIncreaseRadius}>
          Increase Search Radius
        </button>
      )}
    </div>
  );
}
