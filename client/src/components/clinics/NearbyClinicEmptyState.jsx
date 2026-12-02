export function NearbyClinicEmptyState({ radiusKm, onIncreaseRadius }) {
  return (
    <div className="empty-state">
      <h3>No clinics found</h3>
      <p>
        No approved clinics were found within {radiusKm} km. Increase the search radius or select
        another location.
      </p>
      {onIncreaseRadius && (
        <button type="button" className="btn btn--secondary" onClick={onIncreaseRadius}>
          Increase Search Radius
        </button>
      )}
    </div>
  );
}
